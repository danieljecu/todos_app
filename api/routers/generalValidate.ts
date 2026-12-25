import { NextFunction, Response, Request } from "express";
import { validationResult } from "express-validator";

const generalValidate = (req: Request, res: Response, next: NextFunction) => {
  const error = validationResult(req);

  if (!error.isEmpty()) {
    const errors = error.array().map((item) => {
      if ("param" in item && item.param === "password") {
        const { value: _password, ...safeError } = item;
        return safeError;
      }
      return item;
    });
    return res.status(400).json({ errors });
  }

  next();
};

export default generalValidate;
