# SafeDrive

SafeDrive is an Expo React Native mobile application that uses device motion sensors to detect risky driving behavior and calculate a driving safety score. It is designed as a student telematics-style project for detecting harsh braking, harsh acceleration, sharp turns, aggressive steering, excessive device movement, and possible phone handling while driving.

## Project Overview

The app starts each drive at a score of 100. During an active driving session it subscribes to device sensors, processes readings in real time, detects driving events, applies event penalties, and displays a live dashboard. At the end of the drive, the dashboard shows the final score, duration, safety rating, event counts, event timeline, and driving feedback.

## Tech Stack

- Expo
- React Native
- JavaScript
- `expo-sensors`
- `@expo/vector-icons`

## Sensors Used

- Accelerometer: detects device movement and movement magnitude.
- Gyroscope: detects turn rate, steering movement, and phone rotation.
- Device Motion: provides acceleration values used for braking, acceleration, and turn detection.
- Magnetometer: displayed as optional sensor telemetry for compass/magnetic field readings.

## Event Detection Strategy

Sensor readings are sampled every 250 ms to balance real-time responsiveness and battery usage. Each detected event has a cooldown of 1.8 seconds to avoid counting the same physical maneuver multiple times.

The logic assumes the phone is mounted in a stable position in the vehicle. Device Motion `y` acceleration is treated as longitudinal acceleration, Device Motion `x` acceleration is treated as lateral acceleration, and gyroscope `z` is treated as yaw/turn rotation. Real production telematics systems usually calibrate orientation before scoring; this assignment implementation documents the assumption clearly and keeps thresholds explainable.

Detection code is in:

- `src/hooks/useDriveSession.js`
- `src/eventDetection.js`
- `src/constants.js`

## Threshold Values

| Event | Threshold | Penalty |
| --- | --- | --- |
| Harsh Braking | longitudinal acceleration <= -3.4 m/s2 | -5 |
| Harsh Acceleration | longitudinal acceleration >= 3.2 m/s2 | -5 |
| Sharp Turn | yaw rate >= 1.35 rad/s or lateral acceleration >= 3.2 m/s2 | -3 |
| Aggressive Steering | yaw-rate change >= 2.6 rad/s2 | -4 |
| Excessive Device Movement | accelerometer magnitude deviation >= 0.95 g | -4 |
| Possible Phone Handling | movement deviation >= 0.7 g and rotation >= 2.2 rad/s together | -10 |

## Driving Score Calculation

Every drive starts at 100.

```text
finalScore = max(0, 100 - sum(event penalties))
```

Safety ratings:

| Score | Rating |
| --- | --- |
| 90-100 | Excellent |
| 75-89 | Good |
| 60-74 | Moderate |
| 0-59 | Risky |

## Dashboard and Analytics

The dashboard displays:

- Start Drive and End Drive controls
- Drive duration
- Live and final driving score
- Safety rating
- Total detected events
- Event breakdown chart
- Latest accelerometer, gyroscope, device motion, and magnetometer readings
- Event timeline
- Heuristic driving feedback
- Documented threshold panel

## Performance and Battery Considerations

- Sensor subscriptions are created only when a drive starts.
- Sensor subscriptions are removed when the drive ends or the app component unmounts.
- Sampling interval is set to 250 ms instead of maximum sensor frequency.
- Event detection uses refs for high-frequency samples to avoid unnecessary React re-renders.
- UI state updates happen on the processing interval, not on every raw sensor callback.

## How to Run Locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start the Expo development server:

   ```bash
   npm start
   ```

3. Open the app on a physical phone using Expo Go or run it on Android/iOS:

   ```bash
   npm run android
   npm run ios
   ```

Physical device testing is recommended because emulator sensor data may be limited.

## Demo Video Checklist

The demo video should show:

- Starting a driving session.
- Live sensor readings changing.
- Event detection by simulating controlled phone/vehicle movement.
- Score deduction after events.
- Ending the drive.
- Dashboard summary and analytics.
- Explanation of threshold values.
- Code walkthrough of `useDriveSession.js`, `eventDetection.js`, and `constants.js`.

## Assumptions Made

- The phone is mounted securely during normal driving.
- Device orientation is reasonably consistent during a drive.
- Sensor values are noisy, so event cooldowns are used.
- The app is for educational demonstration and should not be used as a production driver-safety system without calibration, route context, speed filtering, and validation with real driving data.

## Screenshots

Add screenshots here after running the app on a device.

## Submission Links

- Public GitHub repository: add your repository URL here.
- Demo video: add your video URL here.
