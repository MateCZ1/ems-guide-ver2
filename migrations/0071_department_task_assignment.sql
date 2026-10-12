-- A Postup task can be for everyone (NULL) or only for some ranks and/or
-- people: JSON {"ranks": [rank ids], "people": [discord ids]}.
ALTER TABLE department_tasks ADD COLUMN assigned_to TEXT;
