import { badRequest } from '../utils/errors.js';
/** validate({ body: schema, query: schema, params: schema }) — replaces req parts with the parsed (clean) data. */ export const validate =
  (schemas) => (req, _res, next) => {
    for (const part of ['params', 'query', 'body']) {
      if (!schemas[part]) continue;
      const result = schemas[part].safeParse(req[part] ?? {});
      if (!result.success) {
        const details = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
        return next(
          badRequest(
            details[0]
              ? `${details[0].field ? details[0].field + ': ' : ''}${details[0].message}`
              : 'Invalid request',
            details
          )
        );
      } // Express 5 makes req.query a getter, so store parsed values separately.
      req.valid = { ...(req.valid || {}), [part]: result.data };
    }
    next();
  };
