import React from "react";
import {
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { EVENT_TYPES, SAFETY_COLORS, THRESHOLDS } from "./src/constants";
import { getSafetyRating } from "./src/scoring";
import { useDriveSession } from "./src/hooks/useDriveSession";

function StatTile({ label, value, icon, tone = "default" }) {
  return (
    <View style={[styles.statTile, tone === "danger" && styles.dangerTile]}>
      <Ionicons
        name={icon}
        size={22}
        color={tone === "danger" ? "#b91c1c" : "#0f766e"}
      />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function SensorCard({ title, values }) {
  return (
    <View style={styles.panel}>
      <Text style={styles.panelTitle}>{title}</Text>
      <View style={styles.sensorRow}>
        {values.map((item) => (
          <View key={item.label} style={styles.sensorValue}>
            <Text style={styles.sensorNumber}>{item.value}</Text>
            <Text style={styles.sensorLabel}>{item.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function EventBreakdown({ counts, total }) {
  return (
    <View style={styles.panel}>
      <Text style={styles.panelTitle}>Event Breakdown</Text>
      {EVENT_TYPES.map((type) => {
        const count = counts[type.key] || 0;
        const width = total > 0 ? `${Math.max(8, (count / total) * 100)}%` : "0%";
        return (
          <View key={type.key} style={styles.breakdownItem}>
            <View style={styles.breakdownHeader}>
              <Text style={styles.breakdownLabel}>{type.label}</Text>
              <Text style={styles.breakdownCount}>{count}</Text>
            </View>
            <View style={styles.barTrack}>
              <View style={[styles.barFill, { width, backgroundColor: type.color }]} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

function Timeline({ events }) {
  const latest = events.slice(-8).reverse();

  return (
    <View style={styles.panel}>
      <Text style={styles.panelTitle}>Event Timeline</Text>
      {latest.length === 0 ? (
        <Text style={styles.emptyText}>No risky events detected yet.</Text>
      ) : (
        latest.map((event) => (
          <View key={event.id} style={styles.timelineItem}>
            <View style={[styles.timelineDot, { backgroundColor: event.color }]} />
            <View style={styles.timelineText}>
              <Text style={styles.timelineTitle}>{event.label}</Text>
              <Text style={styles.timelineMeta}>
                {event.timeLabel} | {event.reason}
              </Text>
            </View>
            <Text style={styles.penalty}>-{event.penalty}</Text>
          </View>
        ))
      )}
    </View>
  );
}

function ThresholdsPanel() {
  return (
    <View style={styles.panel}>
      <Text style={styles.panelTitle}>Detection Thresholds</Text>
      <Text style={styles.thresholdText}>
        {`Brake <= ${THRESHOLDS.harshBrake} m/s2, acceleration >= ${THRESHOLDS.harshAcceleration} m/s2, turn rate >= ${THRESHOLDS.sharpTurnYawRate} rad/s, steering jerk >= ${THRESHOLDS.aggressiveSteeringJerk} rad/s2, movement magnitude >= ${THRESHOLDS.excessiveMovementMagnitude} g, phone handling when strong movement and rotation occur together.`}
      </Text>
    </View>
  );
}

function FeedbackPanel({ events, score }) {
  const feedback = [];
  const counts = events.reduce((acc, event) => {
    acc[event.key] = (acc[event.key] || 0) + 1;
    return acc;
  }, {});

  if ((counts.harshBrake || 0) > 0) feedback.push("Increase following distance to reduce sudden braking.");
  if ((counts.sharpTurn || 0) > 0) feedback.push("Slow down before curves and keep turns smoother.");
  if ((counts.phoneHandling || 0) > 0) feedback.push("Keep the phone mounted and avoid handling it while moving.");
  if ((counts.harshAcceleration || 0) > 0) feedback.push("Apply throttle gradually to improve comfort and efficiency.");
  if (feedback.length === 0 && score >= 90) feedback.push("Clean drive. Keep your phone mounted and maintain steady inputs.");

  return (
    <View style={styles.panel}>
      <Text style={styles.panelTitle}>Driving Feedback</Text>
      {feedback.map((item) => (
        <Text key={item} style={styles.feedbackText}>
          {item}
        </Text>
      ))}
    </View>
  );
}

export default function App() {
  const {
    active,
    durationLabel,
    elapsedSeconds,
    events,
    counts,
    score,
    latestSensor,
    permissionStatus,
    startDrive,
    endDrive,
    resetDrive
  } = useDriveSession();

  const rating = getSafetyRating(score);
  const totalEvents = events.length;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0f172a" />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={styles.appName}>SafeDrive</Text>
            <Text style={styles.subtitle}>Sensor-based driver safety scoring</Text>
          </View>
          <View style={[styles.ratingBadge, { backgroundColor: SAFETY_COLORS[rating] }]}>
            <Text style={styles.ratingText}>{rating}</Text>
          </View>
        </View>

        <View style={styles.scorePanel}>
          <Text style={styles.scoreLabel}>{active ? "Live Score" : "Final Score"}</Text>
          <Text style={styles.scoreValue}>{score}</Text>
          <Text style={styles.permissionText}>
            Motion permission: {permissionStatus || "not requested"}
          </Text>
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.primaryButton, active && styles.disabledButton]}
              onPress={startDrive}
              disabled={active}
            >
              <Ionicons name="play" size={18} color="#ffffff" />
              <Text style={styles.primaryButtonText}>Start Drive</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.secondaryButton, !active && styles.disabledOutline]}
              onPress={endDrive}
              disabled={!active}
            >
              <Ionicons name="stop" size={18} color={active ? "#0f172a" : "#94a3b8"} />
              <Text style={[styles.secondaryButtonText, !active && styles.disabledText]}>
                End Drive
              </Text>
            </TouchableOpacity>
          </View>
          {!active && elapsedSeconds > 0 && (
            <TouchableOpacity style={styles.resetButton} onPress={resetDrive}>
              <Ionicons name="refresh" size={17} color="#334155" />
              <Text style={styles.resetText}>Reset Session</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.statsGrid}>
          <StatTile label="Drive Duration" value={durationLabel} icon="time-outline" />
          <StatTile
            label="Total Events"
            value={totalEvents}
            icon="warning-outline"
            tone={totalEvents > 0 ? "danger" : "default"}
          />
          <StatTile label="Safety Rating" value={rating} icon="shield-checkmark-outline" />
          <StatTile label="Score Deduction" value={100 - score} icon="trending-down-outline" />
        </View>

        <SensorCard
          title="Accelerometer"
          values={[
            { label: "x", value: latestSensor.accelerometer.x.toFixed(2) },
            { label: "y", value: latestSensor.accelerometer.y.toFixed(2) },
            { label: "z", value: latestSensor.accelerometer.z.toFixed(2) }
          ]}
        />
        <SensorCard
          title="Gyroscope"
          values={[
            { label: "x", value: latestSensor.gyroscope.x.toFixed(2) },
            { label: "y", value: latestSensor.gyroscope.y.toFixed(2) },
            { label: "z", value: latestSensor.gyroscope.z.toFixed(2) }
          ]}
        />
        <SensorCard
          title="Device Motion"
          values={[
            { label: "ax", value: latestSensor.motion.x.toFixed(2) },
            { label: "ay", value: latestSensor.motion.y.toFixed(2) },
            { label: "az", value: latestSensor.motion.z.toFixed(2) }
          ]}
        />
        <SensorCard
          title="Magnetometer"
          values={[
            { label: "x", value: latestSensor.magnetometer.x.toFixed(1) },
            { label: "y", value: latestSensor.magnetometer.y.toFixed(1) },
            { label: "z", value: latestSensor.magnetometer.z.toFixed(1) }
          ]}
        />

        <EventBreakdown counts={counts} total={totalEvents} />
        <Timeline events={events} />
        <FeedbackPanel events={events} score={score} />
        <ThresholdsPanel />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#0f172a"
  },
  container: {
    padding: 18,
    paddingBottom: 36,
    backgroundColor: "#f8fafc"
  },
  header: {
    backgroundColor: "#0f172a",
    marginHorizontal: -18,
    marginTop: -18,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  appName: {
    color: "#ffffff",
    fontSize: 30,
    fontWeight: "800"
  },
  subtitle: {
    color: "#cbd5e1",
    marginTop: 4,
    fontSize: 14
  },
  ratingBadge: {
    minWidth: 82,
    height: 38,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center"
  },
  ratingText: {
    color: "#ffffff",
    fontWeight: "800"
  },
  scorePanel: {
    backgroundColor: "#ffffff",
    borderRadius: 8,
    padding: 18,
    marginTop: 18,
    borderWidth: 1,
    borderColor: "#e2e8f0"
  },
  scoreLabel: {
    color: "#64748b",
    fontSize: 13,
    textTransform: "uppercase",
    fontWeight: "700"
  },
  scoreValue: {
    color: "#0f172a",
    fontSize: 72,
    lineHeight: 82,
    fontWeight: "900"
  },
  permissionText: {
    color: "#64748b",
    marginBottom: 14
  },
  actionRow: {
    flexDirection: "row",
    gap: 10
  },
  primaryButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: 8,
    backgroundColor: "#0f766e",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8
  },
  primaryButtonText: {
    color: "#ffffff",
    fontWeight: "800"
  },
  secondaryButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8
  },
  secondaryButtonText: {
    color: "#0f172a",
    fontWeight: "800"
  },
  disabledButton: {
    backgroundColor: "#94a3b8"
  },
  disabledOutline: {
    borderColor: "#e2e8f0"
  },
  disabledText: {
    color: "#94a3b8"
  },
  resetButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
    gap: 6
  },
  resetText: {
    color: "#334155",
    fontWeight: "700"
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 14
  },
  statTile: {
    width: "48.5%",
    backgroundColor: "#ffffff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 14,
    minHeight: 110
  },
  dangerTile: {
    backgroundColor: "#fff7ed",
    borderColor: "#fed7aa"
  },
  statValue: {
    color: "#0f172a",
    fontSize: 24,
    fontWeight: "900",
    marginTop: 10
  },
  statLabel: {
    color: "#64748b",
    marginTop: 4
  },
  panel: {
    backgroundColor: "#ffffff",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 16,
    marginTop: 14
  },
  panelTitle: {
    color: "#0f172a",
    fontSize: 17,
    fontWeight: "800",
    marginBottom: 12
  },
  sensorRow: {
    flexDirection: "row",
    gap: 10
  },
  sensorValue: {
    flex: 1,
    backgroundColor: "#f1f5f9",
    borderRadius: 8,
    minHeight: 64,
    alignItems: "center",
    justifyContent: "center"
  },
  sensorNumber: {
    color: "#0f172a",
    fontSize: 18,
    fontWeight: "800"
  },
  sensorLabel: {
    color: "#64748b",
    marginTop: 2
  },
  breakdownItem: {
    marginBottom: 12
  },
  breakdownHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6
  },
  breakdownLabel: {
    color: "#334155",
    fontWeight: "700"
  },
  breakdownCount: {
    color: "#0f172a",
    fontWeight: "800"
  },
  barTrack: {
    height: 9,
    borderRadius: 5,
    backgroundColor: "#e2e8f0",
    overflow: "hidden"
  },
  barFill: {
    height: 9,
    borderRadius: 5
  },
  timelineItem: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 54,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9"
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 10
  },
  timelineText: {
    flex: 1
  },
  timelineTitle: {
    color: "#0f172a",
    fontWeight: "800"
  },
  timelineMeta: {
    color: "#64748b",
    marginTop: 2,
    fontSize: 12
  },
  penalty: {
    color: "#b91c1c",
    fontWeight: "900",
    marginLeft: 8
  },
  emptyText: {
    color: "#64748b"
  },
  thresholdText: {
    color: "#475569",
    lineHeight: 21
  },
  feedbackText: {
    color: "#334155",
    lineHeight: 22,
    marginBottom: 8
  }
});
