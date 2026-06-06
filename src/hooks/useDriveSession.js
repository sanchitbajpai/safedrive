import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Accelerometer,
  DeviceMotion,
  Gyroscope,
  Magnetometer
} from "expo-sensors";
import { SENSOR_INTERVAL_MS } from "../constants";
import { buildInitialSensorSample, detectDrivingEvents } from "../eventDetection";
import { calculateScore } from "../scoring";

function formatDuration(seconds) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}m ${String(rest).padStart(2, "0")}s`;
}

function normalizeVector(data) {
  return {
    x: Number(data?.x || 0),
    y: Number(data?.y || 0),
    z: Number(data?.z || 0)
  };
}

function extractMotionVector(data) {
  const acceleration = data?.acceleration || data?.accelerationIncludingGravity;
  return normalizeVector(acceleration);
}

export function useDriveSession() {
  const [active, setActive] = useState(false);
  const [startedAt, setStartedAt] = useState(null);
  const [endedAt, setEndedAt] = useState(null);
  const [tick, setTick] = useState(Date.now());
  const [events, setEvents] = useState([]);
  const [latestSensor, setLatestSensor] = useState(buildInitialSensorSample());
  const [permissionStatus, setPermissionStatus] = useState(null);

  const subscriptionsRef = useRef([]);
  const sampleRef = useRef(buildInitialSensorSample());
  const detectionRef = useRef({
    startedAt: null,
    lastEventAt: {},
    lastGyroscope: { x: 0, y: 0, z: 0 },
    lastSampleAt: null
  });
  const eventsRef = useRef([]);

  const cleanupSubscriptions = useCallback(() => {
    subscriptionsRef.current.forEach((subscription) => subscription?.remove?.());
    subscriptionsRef.current = [];
  }, []);

  const requestSensorPermission = useCallback(async () => {
    if (!DeviceMotion.requestPermissionsAsync) {
      setPermissionStatus("granted");
      return true;
    }

    const permission = await DeviceMotion.requestPermissionsAsync();
    setPermissionStatus(permission.status);
    return permission.granted || permission.status === "granted";
  }, []);

  const processSample = useCallback(() => {
    const context = detectionRef.current;
    const sample = sampleRef.current;
    const detected = detectDrivingEvents(sample, context);

    if (detected.length > 0) {
      detected.forEach((event) => {
        context.lastEventAt[event.key] = event.timestamp;
      });
      eventsRef.current = [...eventsRef.current, ...detected];
      setEvents(eventsRef.current);
    }

    context.lastGyroscope = sample.gyroscope;
    context.lastSampleAt = Date.now();
    setLatestSensor({ ...sample });
  }, []);

  const startDrive = useCallback(async () => {
    const allowed = await requestSensorPermission();
    if (!allowed) return;

    cleanupSubscriptions();
    Accelerometer.setUpdateInterval(SENSOR_INTERVAL_MS);
    Gyroscope.setUpdateInterval(SENSOR_INTERVAL_MS);
    DeviceMotion.setUpdateInterval(SENSOR_INTERVAL_MS);
    Magnetometer.setUpdateInterval(SENSOR_INTERVAL_MS * 2);

    const now = Date.now();
    sampleRef.current = buildInitialSensorSample();
    eventsRef.current = [];
    detectionRef.current = {
      startedAt: now,
      lastEventAt: {},
      lastGyroscope: { x: 0, y: 0, z: 0 },
      lastSampleAt: now
    };

    setEvents([]);
    setLatestSensor(buildInitialSensorSample());
    setStartedAt(now);
    setEndedAt(null);
    setActive(true);

    subscriptionsRef.current = [
      Accelerometer.addListener((data) => {
        sampleRef.current = {
          ...sampleRef.current,
          accelerometer: normalizeVector(data)
        };
      }),
      Gyroscope.addListener((data) => {
        sampleRef.current = {
          ...sampleRef.current,
          gyroscope: normalizeVector(data)
        };
      }),
      DeviceMotion.addListener((data) => {
        sampleRef.current = {
          ...sampleRef.current,
          motion: extractMotionVector(data)
        };
      }),
      Magnetometer.addListener((data) => {
        sampleRef.current = {
          ...sampleRef.current,
          magnetometer: normalizeVector(data)
        };
      })
    ];
  }, [cleanupSubscriptions, requestSensorPermission]);

  const endDrive = useCallback(() => {
    cleanupSubscriptions();
    setEndedAt(Date.now());
    setActive(false);
  }, [cleanupSubscriptions]);

  const resetDrive = useCallback(() => {
    cleanupSubscriptions();
    sampleRef.current = buildInitialSensorSample();
    eventsRef.current = [];
    detectionRef.current = {
      startedAt: null,
      lastEventAt: {},
      lastGyroscope: { x: 0, y: 0, z: 0 },
      lastSampleAt: null
    };
    setActive(false);
    setStartedAt(null);
    setEndedAt(null);
    setEvents([]);
    setLatestSensor(buildInitialSensorSample());
  }, [cleanupSubscriptions]);

  useEffect(() => {
    if (!active) return undefined;

    const interval = setInterval(() => {
      setTick(Date.now());
      processSample();
    }, SENSOR_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [active, processSample]);

  useEffect(() => cleanupSubscriptions, [cleanupSubscriptions]);

  const elapsedSeconds = useMemo(() => {
    if (!startedAt) return 0;
    const end = active ? tick : endedAt || tick;
    return Math.max(0, Math.floor((end - startedAt) / 1000));
  }, [active, endedAt, startedAt, tick]);

  const counts = useMemo(
    () =>
      events.reduce((acc, event) => {
        acc[event.key] = (acc[event.key] || 0) + 1;
        return acc;
      }, {}),
    [events]
  );

  const score = useMemo(() => calculateScore(events), [events]);

  return {
    active,
    durationLabel: formatDuration(elapsedSeconds),
    elapsedSeconds,
    events,
    counts,
    score,
    latestSensor,
    permissionStatus,
    startDrive,
    endDrive,
    resetDrive
  };
}
