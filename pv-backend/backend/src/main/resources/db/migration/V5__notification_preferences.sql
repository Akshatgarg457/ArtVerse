-- Notification preference switches stored per user.
-- Defaults preserve existing behaviour: all in-app notifications remain enabled.

ALTER TABLE users
    ADD COLUMN notify_order_updates BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN notify_review_updates BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN notify_account_updates BOOLEAN NOT NULL DEFAULT TRUE;
