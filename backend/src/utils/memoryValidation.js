const ALLOWED_CATEGORIES = ["Travel", "Family", "Milestone", "Food", "Other"];

function isValidDate(value) {
  if (typeof value !== "string") {
    return false;
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

function validateMemoryFields(data, isCreate = false) {
  const errors = [];

  if (isCreate || data.title !== undefined) {
    if (typeof data.title !== "string" || !data.title.trim()) {
      errors.push("A valid title is required.");
    }
  }

  if (isCreate || data.memory_date !== undefined) {
    if (!isValidDate(data.memory_date)) {
      errors.push("memory_date must use YYYY-MM-DD format.");
    }
  }

  if (isCreate || data.category !== undefined) {
    if (!ALLOWED_CATEGORIES.includes(data.category)) {
      errors.push("A valid category is required.");
    }
  }

  if (data.description !== undefined && typeof data.description !== "string") {
    errors.push("Description must be a string.");
  }

  if (
    data.location_name !== undefined &&
    data.location_name !== null &&
    typeof data.location_name !== "string"
  ) {
    errors.push("Location name must be a string or null.");
  }

  const hasLatitude = data.latitude !== undefined;
  const hasLongitude = data.longitude !== undefined;

  if (hasLatitude !== hasLongitude) {
    errors.push("Latitude and longitude must be provided together.");
  }

  if (hasLatitude && hasLongitude) {
    const bothNull = data.latitude === null && data.longitude === null;

    if (!bothNull) {
      const validLatitude =
        typeof data.latitude === "number" &&
        Number.isFinite(data.latitude) &&
        data.latitude >= -90 &&
        data.latitude <= 90;

      const validLongitude =
        typeof data.longitude === "number" &&
        Number.isFinite(data.longitude) &&
        data.longitude >= -180 &&
        data.longitude <= 180;

      if (!validLatitude || !validLongitude) {
        errors.push("Coordinates are invalid.");
      }
    }
  }

  return errors;
}

module.exports = {
  ALLOWED_CATEGORIES,
  isValidDate,
  validateMemoryFields,
};
