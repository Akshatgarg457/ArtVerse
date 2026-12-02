-- Account recovery: usernames and security questions
ALTER TABLE users ADD COLUMN username VARCHAR(50) NULL AFTER email;
ALTER TABLE users ADD COLUMN security_question VARCHAR(120) NULL AFTER password_hash;
ALTER TABLE users ADD COLUMN security_answer_hash VARCHAR(255) NULL AFTER security_question;

CREATE UNIQUE INDEX uk_users_username ON users (username);
