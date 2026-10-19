-- Who handles the responses of a department's public form, picked by the Chief:
-- JSON {"deputies": true|false, "members": ["<discord id>", ...]}. NULL = the
-- default (the Chief + deputies with the forms right). The Chief and admins
-- always can.
ALTER TABLE public_forms ADD COLUMN handlers TEXT;
