-- The Discord message a defect was posted as, so its "Opraveno" button can be
-- taken down once the defect is fixed (on the web or from Discord).
ALTER TABLE vehicle_defects ADD COLUMN discord_channel_id TEXT;
ALTER TABLE vehicle_defects ADD COLUMN discord_message_id TEXT;
