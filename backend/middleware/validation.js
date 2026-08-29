// Validation middleware for common inputs

function validateBloodGroup(bloodGroup) {
  const valid = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
  return valid.includes(bloodGroup);
}

function validatePhone(phone) {
  // Indian phone number: 10 digits
  const cleaned = phone.replace(/\D/g, '');
  return cleaned.length === 10 && /^[6-9]\d{9}$/.test(cleaned);
}

function validateUrgency(urgency) {
  const valid = ["normal", "urgent", "emergency"];
  return valid.includes(urgency);
}

function validateRequestInput(req, res, next) {
  const { bloodGroup, city, reason, urgency } = req.body;

  if (!bloodGroup || !validateBloodGroup(bloodGroup)) {
    return res.status(400).json({ message: "Invalid blood group. Must be one of: A+, A-, B+, B-, AB+, AB-, O+, O-" });
  }

  if (!city || typeof city !== 'string' || city.trim().length < 2) {
    return res.status(400).json({ message: "City is required and must be at least 2 characters" });
  }

  if (!reason || typeof reason !== 'string' || reason.trim().length < 5) {
    return res.status(400).json({ message: "Reason is required and must be at least 5 characters" });
  }

  if (urgency && !validateUrgency(urgency)) {
    return res.status(400).json({ message: "Invalid urgency level. Must be: normal, urgent, or emergency" });
  }

  // Sanitize inputs
  req.body.city = city.trim();
  req.body.reason = reason.trim();
  if (req.body.message) req.body.message = req.body.message.trim();

  next();
}

function validateUserRegistration(req, res, next) {
  const { username, password, fullName, dob, bloodGroup, phone, city, weight } = req.body;

  if (!username || username.length < 3) {
    return res.status(400).json({ message: "Username must be at least 3 characters" });
  }

  if (!password || password.length < 6) {
    return res.status(400).json({ message: "Password must be at least 6 characters" });
  }

  if (!fullName || fullName.trim().length < 2) {
    return res.status(400).json({ message: "Full name is required" });
  }

  if (!dob || isNaN(Date.parse(dob))) {
    return res.status(400).json({ message: "Valid date of birth is required" });
  }

  if (!bloodGroup || !validateBloodGroup(bloodGroup)) {
    return res.status(400).json({ message: "Invalid blood group" });
  }

  if (!phone || !validatePhone(phone)) {
    return res.status(400).json({ message: "Invalid phone number. Must be a valid 10-digit Indian number" });
  }

  if (!city || city.trim().length < 2) {
    return res.status(400).json({ message: "City is required" });
  }

  if (weight && (isNaN(weight) || weight < 40 || weight > 200)) {
    return res.status(400).json({ message: "Weight must be between 40 and 200 kg" });
  }

  // Sanitize
  req.body.username = username.trim().toLowerCase();
  req.body.fullName = fullName.trim();
  req.body.city = city.trim();

  next();
}

function validateDonorSearch(req, res, next) {
  const { bloodGroup, city } = req.query;

  if (bloodGroup && !validateBloodGroup(bloodGroup)) {
    return res.status(400).json({ message: "Invalid blood group" });
  }

  next();
}

module.exports = {
  validateRequestInput,
  validateUserRegistration,
  validateDonorSearch,
  validateBloodGroup,
  validatePhone,
  validateUrgency
};
