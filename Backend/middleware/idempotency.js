const crypto = require('node:crypto');
const IdempotencyRecord = require('../models/IdempotencyRecord');

const COMPLETED_RETENTION_MS = 24 * 60 * 60 * 1000;
const PROCESSING_RETENTION_MS = 5 * 60 * 1000;

const getRequestHash = (body) =>
  crypto.createHash('sha256').update(JSON.stringify(body ?? {})).digest('hex');

function idempotency(action) {
  return async (req, res, next) => {
    const key = req.get('Idempotency-Key');
    if (typeof key !== 'string' || !/^[\w.-]{8,128}$/.test(key)) {
      return res.status(400).json({
        success: false,
        message: 'A valid Idempotency-Key header is required.',
      });
    }

    const owner = req.user?._id || req.user?.id;
    const requestHash = getRequestHash(req.body);
    const filter = { owner, action, key };

    try {
      let record = await IdempotencyRecord.findOne(filter);
      if (record) {
        if (record.requestHash !== requestHash) {
          return res.status(409).json({
            success: false,
            message: 'This Idempotency-Key was already used with a different request.',
          });
        }
        if (record.state === 'completed') {
          return res.status(record.statusCode).json(record.responseBody);
        }
        return res.status(409).json({
          success: false,
          message: 'This request is already being processed. Retry with the same key shortly.',
        });
      }

      try {
        record = await IdempotencyRecord.create({
          ...filter,
          requestHash,
          state: 'processing',
          expiresAt: new Date(Date.now() + PROCESSING_RETENTION_MS),
        });
      } catch (error) {
        if (error.code !== 11000) throw error;
        record = await IdempotencyRecord.findOne(filter);
        if (!record) throw error;
        if (record.requestHash !== requestHash) {
          return res.status(409).json({
            success: false,
            message: 'This Idempotency-Key was already used with a different request.',
          });
        }
        if (record.state === 'completed') {
          return res.status(record.statusCode).json(record.responseBody);
        }
        return res.status(409).json({
          success: false,
          message: 'This request is already being processed. Retry with the same key shortly.',
        });
      }

      const sendJson = res.json.bind(res);
      res.json = (body) => {
        const statusCode = res.statusCode;
        const persistence = statusCode >= 500
          ? IdempotencyRecord.deleteOne({ _id: record._id })
          : (() => {
              record.state = 'completed';
              record.statusCode = statusCode;
              record.responseBody = body;
              record.expiresAt = new Date(Date.now() + COMPLETED_RETENTION_MS);
              return record.save();
            })();

        persistence
          .then(() => sendJson(body))
          .catch(next);
        return res;
      };

      return next();
    } catch (error) {
      return next(error);
    }
  };
}

module.exports = idempotency;
