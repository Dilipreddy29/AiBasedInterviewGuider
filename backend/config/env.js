function requireEnv(name) {
  const value = process.env[name];
  if (!value || String(value).trim() === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function getEnv() {
  const nodeEnv = process.env.NODE_ENV || 'development';

  const env = {
    NODE_ENV: nodeEnv,
    PORT: Number(process.env.PORT || 5000),
    FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:5173',
    MONGODB_URI: requireEnv('MONGODB_URI'),
    JWT_SECRET: requireEnv('JWT_SECRET'),
    JWT_EXPIRE: process.env.JWT_EXPIRE || '7d',
    GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
    OPENAI_API_KEY: process.env.OPENAI_API_KEY || '',
    SMTP: {
      host: process.env.SMTP_HOST || '',
      port: process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : 0,
      secure: String(process.env.SMTP_SECURE || 'false').toLowerCase() === 'true',
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || '',
      from: process.env.SMTP_FROM || 'no-reply@example.com'
    }
  };

  return env;
}

module.exports = { getEnv };

