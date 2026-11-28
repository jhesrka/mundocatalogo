const ok = (res, data = {}, message = 'OK', statusCode = 200) =>
  res.status(statusCode).json({ ok: true, message, ...data });

const fail = (res, message = 'Error', statusCode = 400, errors = null) =>
  res.status(statusCode).json({ ok: false, message, ...(errors ? { errors } : {}) });

const paginate = (res, data, total, page, limit) =>
  res.json({
    ok: true,
    data,
    pagination: {
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / limit),
    },
  });

module.exports = { ok, fail, paginate };
