export const SENSOR_INTERVAL_MS = 250;
export const EVENT_COOLDOWN_MS = 1800;

export const THRESHOLDS = {
  harshBrake: -3.4,
  harshAcceleration: 3.2,
  sharpTurnYawRate: 1.35,
  aggressiveSteeringJerk: 2.6,
  excessiveMovementMagnitude: 0.95,
  phoneHandlingRotation: 2.2,
  phoneHandlingMovement: 0.7
};

export const EVENT_TYPES = [
  {
    key: "harshBrake",
    label: "Harsh Braking",
    penalty: 5,
    color: "#dc2626"
  },
  {
    key: "harshAcceleration",
    label: "Harsh Acceleration",
    penalty: 5,
    color: "#ea580c"
  },
  {
    key: "sharpTurn",
    label: "Sharp Turn",
    penalty: 3,
    color: "#ca8a04"
  },
  {
    key: "aggressiveSteering",
    label: "Aggressive Steering",
    penalty: 4,
    color: "#7c3aed"
  },
  {
    key: "excessiveMovement",
    label: "Excessive Device Movement",
    penalty: 4,
    color: "#0891b2"
  },
  {
    key: "phoneHandling",
    label: "Possible Phone Handling",
    penalty: 10,
    color: "#be123c"
  }
];

export const SAFETY_COLORS = {
  Excellent: "#15803d",
  Good: "#0f766e",
  Moderate: "#ca8a04",
  Risky: "#dc2626"
};
