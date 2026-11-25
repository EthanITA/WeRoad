import z from "zod";

export const env = z
  .object({
    DATABASE_FILE: z.string().default(".data/weroad.db"),
  })
  .parse(process.env);
