-- One shared photo per vehicle type (e.g. all ambulances): used by every
-- vehicle of that type that has no photo of its own.
CREATE TABLE vehicle_kind_images (
  kind TEXT PRIMARY KEY,
  image_key TEXT NOT NULL,
  image_type TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  updated_by_name TEXT
);
