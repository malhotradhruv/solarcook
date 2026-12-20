/**
 * Solar Geometry & Kinematics Engine
 * Grounded in Duffie & Beckman (Solar Engineering of Thermal Processes)
 * and Silva et al. (2025) solar box-cooker aperture alignment.
 */

/**
 * Returns the day of the year (1 - 365/366).
 * Defaults to June 21 (Day 172, Summer Solstice calibration in Silva et al.).
 */
export function getDayOfYear(date = new Date()) {
  if (typeof date === 'number') return Math.max(1, Math.min(366, Math.round(date)));
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date - start;
  const oneDay = 1000 * 60 * 60 * 24;
  return Math.floor(diff / oneDay);
}

/**
 * Solar Declination angle delta (degrees)
 * Cooper's equation: delta = 23.45 * sin((360 / 365) * (284 + n))
 */
export function getSolarDeclinationDeg(dayOfYear = 172) {
  const n = dayOfYear;
  const angleRad = ((360 / 365) * (284 + n) * Math.PI) / 180;
  return 23.45 * Math.sin(angleRad);
}

/**
 * Solar Hour Angle omega (degrees)
 * Solar noon (12:00) = 0 deg, Morning (-), Afternoon (+)
 * 1 hour = 15 degrees.
 */
export function getSolarHourAngleDeg(solarHour = 12.0) {
  return 15.0 * (solarHour - 12.0);
}

/**
 * Computes Solar Altitude (alpha_s) and Solar Azimuth (gamma_s) in degrees.
 * Azimuth convention: 0 deg = Due South, -90 deg = East, +90 deg = West.
 */
export function getSolarAltitudeAndAzimuth(latitudeDeg, declinationDeg, hourAngleDeg) {
  const phi = (latitudeDeg * Math.PI) / 180;
  const delta = (declinationDeg * Math.PI) / 180;
  const omega = (hourAngleDeg * Math.PI) / 180;

  // sin(alpha_s) = sin(phi)*sin(delta) + cos(phi)*cos(delta)*cos(omega)
  const sinAlpha = Math.sin(phi) * Math.sin(delta) + Math.cos(phi) * Math.cos(delta) * Math.cos(omega);
  const clampedSinAlpha = Math.max(-1.0, Math.min(1.0, sinAlpha));
  const alphaRad = Math.asin(clampedSinAlpha);
  const altitudeDeg = Math.max(0, (alphaRad * 180) / Math.PI);

  // If sun is below horizon or zenith is directly overhead
  if (altitudeDeg <= 0.01) {
    return { altitudeDeg: 0, azimuthDeg: omega < 0 ? -90 : 90 };
  }

  const cosAlpha = Math.cos(alphaRad);
  // cos(gamma_s) = (sin(alpha)*sin(phi) - sin(delta)) / (cos(alpha)*cos(phi))
  const cosGamma = (Math.sin(alphaRad) * Math.sin(phi) - Math.sin(delta)) / (cosAlpha * Math.cos(phi));
  const clampedCosGamma = Math.max(-1.0, Math.min(1.0, cosGamma));
  const gammaRad = Math.acos(clampedCosGamma);
  const gammaMagDeg = (gammaRad * 180) / Math.PI;

  // Azimuth sign: negative in morning (east), positive in afternoon (west)
  const azimuthDeg = hourAngleDeg < 0 ? -gammaMagDeg : gammaMagDeg;

  return { altitudeDeg, azimuthDeg };
}

/**
 * Computes Angle of Incidence (theta_i) in degrees on a collector tilted at beta degrees.
 * Collector surface azimuth is 0 deg (Facing Due South).
 *
 * cos(theta_i) = sin(alpha_s)*cos(beta) + cos(alpha_s)*sin(beta)*cos(gamma_s - gamma_c)
 */
export function getGlazingIncidenceAngle(altitudeDeg, azimuthDeg, tiltDeg, surfaceAzimuthDeg = 0.0) {
  const alpha = (altitudeDeg * Math.PI) / 180;
  const beta = (tiltDeg * Math.PI) / 180;
  const gammaDiff = ((azimuthDeg - surfaceAzimuthDeg) * Math.PI) / 180;

  const cosTheta = Math.sin(alpha) * Math.cos(beta) + Math.cos(alpha) * Math.sin(beta) * Math.cos(gammaDiff);
  const clampedCosTheta = Math.max(0.0, Math.min(1.0, cosTheta));
  const incidenceRad = Math.acos(clampedCosTheta);
  const incidenceDeg = (incidenceRad * 180) / Math.PI;

  return {
    incidenceDeg,
    cosIncidence: clampedCosTheta,
  };
}

/**
 * Calculates 3D Cartesian coordinates for the sun on a celestial dome.
 * Coordinates match Three.js coordinate space:
 * +Y = Zenith (Up)
 * +Z = Due South (Solar collector front)
 * -Z = Due North
 * +X = Due West
 * -X = Due East
 */
export function getSunPosition3D(latitudeDeg, dayOfYear, solarHour, radius = 3.2) {
  const declinationDeg = getSolarDeclinationDeg(dayOfYear);
  const hourAngleDeg = getSolarHourAngleDeg(solarHour);
  const { altitudeDeg, azimuthDeg } = getSolarAltitudeAndAzimuth(latitudeDeg, declinationDeg, hourAngleDeg);

  const alphaRad = (altitudeDeg * Math.PI) / 180;
  const gammaRad = (azimuthDeg * Math.PI) / 180;

  // Spherical to Cartesian mapping
  // South is +Z, West is +X, East is -X, Up is +Y
  const x = radius * Math.cos(alphaRad) * Math.sin(gammaRad);
  const y = Math.max(0.05, radius * Math.sin(alphaRad));
  const z = radius * Math.cos(alphaRad) * Math.cos(gammaRad);

  return {
    position: [x, y, z],
    altitudeDeg,
    azimuthDeg,
    declinationDeg,
    hourAngleDeg,
  };
}

/**
 * Generates an array of [x, y, z] points tracing the diurnal celestial sun-arc
 * from 09:00 to 17:00 (Silva et al. daily simulation window).
 */
export function getSolarArcPoints(latitudeDeg, dayOfYear = 172, radius = 3.2, numPoints = 33) {
  const points = [];
  const startHour = 9.0;
  const endHour = 17.0;
  const step = (endHour - startHour) / (numPoints - 1);

  for (let i = 0; i < numPoints; i++) {
    const h = startHour + i * step;
    const { position } = getSunPosition3D(latitudeDeg, dayOfYear, h, radius);
    points.push(position);
  }
  return points;
}

/**
 * Calculates the optical capture gain of the latitude-adjusted tilt
 * versus the unadjusted 15-degree fixed baseline.
 */
export function calculateCaptureEfficiencyGain(
  latitudeDeg,
  dayOfYear = 172,
  solarHour = 12.0,
  optimalTiltDeg = 28.0,
  baselineTiltDeg = 15.0
) {
  const declinationDeg = getSolarDeclinationDeg(dayOfYear);
  const hourAngleDeg = getSolarHourAngleDeg(solarHour);
  const { altitudeDeg, azimuthDeg } = getSolarAltitudeAndAzimuth(latitudeDeg, declinationDeg, hourAngleDeg);

  const opt = getGlazingIncidenceAngle(altitudeDeg, azimuthDeg, optimalTiltDeg, 0.0);
  const base = getGlazingIncidenceAngle(altitudeDeg, azimuthDeg, baselineTiltDeg, 0.0);

  const cosOpt = opt.cosIncidence;
  const cosBase = base.cosIncidence;

  let gainPct = 0;
  if (cosBase > 0.001) {
    gainPct = ((cosOpt - cosBase) / cosBase) * 100;
  }

  return {
    solarAltitudeDeg: altitudeDeg,
    solarAzimuthDeg: azimuthDeg,
    optimalTiltDeg,
    baselineTiltDeg,
    optimalIncidenceDeg: opt.incidenceDeg,
    baselineIncidenceDeg: base.incidenceDeg,
    cosOptimal: cosOpt,
    cosBaseline: cosBase,
    gainPct: Math.max(0, gainPct),
  };
}

/**
 * Formats decimal solar hour into HH:MM string (e.g. 12.5 -> "12:30").
 */
export function formatSolarTime(decimalHour) {
  const hours = Math.floor(decimalHour);
  const minutes = Math.round((decimalHour - hours) * 60);
  const paddedHours = hours.toString().padStart(2, '0');
  const paddedMinutes = minutes.toString().padStart(2, '0');
  return `${paddedHours}:${paddedMinutes}`;
}


/**
 * Convenient unified kinematic solver returning solar altitude, azimuth,
 * declination, hour angle, and glazing incidence angle.
 */
export function computeSolarKinematics(latitudeDeg, solarHour = 12.0, dayOfYear = 172, tiltDeg = 28.0) {
  const declinationDeg = getSolarDeclinationDeg(dayOfYear);
  const hourAngleDeg = getSolarHourAngleDeg(solarHour);
  const { altitudeDeg, azimuthDeg } = getSolarAltitudeAndAzimuth(latitudeDeg, declinationDeg, hourAngleDeg);
  const { incidenceDeg, cosIncidence } = getGlazingIncidenceAngle(altitudeDeg, azimuthDeg, tiltDeg, 0.0);

  return {
    solarAltitudeDeg: altitudeDeg,
    solarAzimuthDeg: azimuthDeg,
    declinationDeg,
    hourAngleDeg,
    glazingIncidenceAngleDeg: incidenceDeg,
    cosIncidence,
  };
}
