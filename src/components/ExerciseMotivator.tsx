import React, { useState, useEffect } from "react";
import { Play, Square, Award, Dumbbell, ShieldAlert, Zap, Timer } from "lucide-react";

interface ExerciseMotivatorProps {
  onExerciseCompleted: (minutes: number) => void;
  targetWorkouts: number;
  isDarkMode?: boolean;
}

export default function ExerciseMotivator({
  onExerciseCompleted,
  targetWorkouts,
  isDarkMode = true,
}: ExerciseMotivatorProps) {
  const [timerActive, setTimerActive] = useState(false);
  const [timeLeft, setTimeLeft] = useState(300); // 5 minutes desk stretch timer
  const [currentStretchIndex, setCurrentStretchIndex] = useState(0);

  const stretchInstructions = [
    { title: "Neck Release Stretch", desc: "Slowly tilt your head towards your right shoulder and hold for 15 seconds. Repeat on the left side." },
    { title: "Shoulder Rolls & Shrugs", desc: "Roll your shoulders backwards 10 times, then forward. Relieves desk upper-back tension." },
    { title: "Seated Spinal Twist", desc: "Sit up tall, place your left hand on your right knee and twist your torso right. Hold, then swap." },
    { title: "Rest & Focus Deep Breathing", desc: "Inhale slowly for 4 seconds, block the chest for 4, exhale for 5. Calm your nervous system." },
    { title: "Desk Wrist Extension", desc: "Extend your right arm forward, fingers pointing down, pull fingers gently with your left hand." },
  ];

  useEffect(() => {
    let interval: any = null;
    if (timerActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
        
        // Rotate stretches every 60 seconds
        const index = Math.floor((300 - (timeLeft - 1)) / 60) % stretchInstructions.length;
        setCurrentStretchIndex(index);
      }, 1000);
    } else if (timeLeft === 0 && timerActive) {
      setTimerActive(false);
      setTimeLeft(300);
      onExerciseCompleted(5); // Completed 5 mins stretch
      alert("Excellent work! You built up 5 minutes of mindful physical activities toward your goals.");
    }

    return () => clearInterval(interval);
  }, [timerActive, timeLeft]);

  const handleStartTimer = () => {
    setTimerActive(true);
  };

  const handleStopTimer = () => {
    setTimerActive(false);
    setTimeLeft(300);
  };

  const minutesStr = Math.floor(timeLeft / 60).toString().padStart(2, "0");
  const secondsStr = (timeLeft % 60).toString().padStart(2, "0");

  const cardClass = isDarkMode 
    ? "bg-[#111] border border-white/5 text-slate-100 rounded-3xl p-6 shadow-md"
    : "bg-white border border-black/5 text-slate-800 rounded-3xl p-6 shadow-md";

  const blockClass = isDarkMode
    ? "bg-white/[0.02] border-white/5"
    : "bg-slate-50 border-black/5";

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* TIMER SECTION */}
        <section className={`${cardClass} flex flex-col justify-between space-y-4`}>
          <div className="flex items-center space-x-2.5 pb-2 border-b border-slate-800/20">
            <Timer className="w-5.5 h-5.5 text-orange-400" />
            <h3 className="text-md font-bold font-display">Stretch Break</h3>
          </div>

          <div className="flex flex-col items-center justify-center py-6 space-y-4">
            {/* LARGE COUNTDOWN GAUGE */}
            <div className="relative flex items-center justify-center w-36 h-36">
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="72"
                  cy="72"
                  r="64"
                  stroke={isDarkMode ? "#1e1b4b" : "#e2e8f0"}
                  strokeWidth="8"
                  fill="transparent"
                />
                <circle
                  cx="72"
                  cy="72"
                  r="64"
                  stroke="#f97316"
                  strokeWidth="8"
                  fill="transparent"
                  strokeDasharray="402"
                  strokeDashoffset={402 - (timeLeft / 300) * 402}
                  className="transition-all duration-1000"
                />
              </svg>
              <span className={`absolute text-2xl font-bold font-mono ${isDarkMode ? "text-white" : "text-slate-900"}`}>
                {minutesStr}:{secondsStr}
              </span>
            </div>

            {/* STRETCH CONTENT OVERVIEW */}
            <div className="text-center space-y-1 max-w-sm px-4">
              <h4 className="text-sm font-bold text-orange-400 font-display">
                {stretchInstructions[currentStretchIndex].title}
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed font-medium">
                {stretchInstructions[currentStretchIndex].desc}
              </p>
            </div>
          </div>

          <div className="flex justify-center space-x-3 pt-2">
            {!timerActive ? (
              <button
                onClick={handleStartTimer}
                className="flex items-center space-x-1.5 bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs py-2.5 px-6 rounded-xl transition shadow-md cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Start Stretch</span>
              </button>
            ) : (
              <button
                onClick={handleStopTimer}
                className="flex items-center space-x-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs py-2.5 px-6 rounded-xl transition cursor-pointer"
              >
                <Square className="w-4 h-4" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </section>

        {/* WORKOUT QUICK CARDS */}
        <section className={`${cardClass} flex flex-col justify-between space-y-4`}>
          <div className="flex items-center space-x-2.5 pb-2 border-b border-slate-800/20">
            <Dumbbell className="w-5.5 h-5.5 text-orange-400" />
            <h3 className="text-md font-bold font-display">HIIT Cardio</h3>
          </div>

          <div className="space-y-3">
            {[
              { name: "5-Min Quick HIIT Session", duration: "5 mins", difficulty: "Medium", pts: "15 XP", impact: "Boost metabolism & mental fog" },
              { name: "Desk Squats & Lunges Combo", duration: "3 mins", difficulty: "Easy", pts: "10 XP", impact: "Re-energize legs and back alignment" },
              { name: "Core Centered Plank Challenge", duration: "2 mins", difficulty: "Hard", pts: "20 XP", impact: "Actively strengthen posture foundation" }
            ].map((workout, idx) => (
              <div
                key={idx}
                className={`p-3 border rounded-xl flex items-center justify-between hover:border-orange-500/20 transition ${blockClass}`}
              >
                <div className="space-y-0.5">
                  <h4 className={`text-xs font-bold ${isDarkMode ? "text-white" : "text-slate-950"}`}>{workout.name}</h4>
                  <p className="text-[10px] text-slate-500 font-medium">{workout.impact}</p>
                  <p className="text-[9px] text-orange-400 font-bold font-mono">{workout.duration} &bull; {workout.difficulty}</p>
                </div>
                <button
                  onClick={() => {
                    onExerciseCompleted(parseInt(workout.duration));
                    alert(`Workout logged successfully! +${workout.duration} minutes of health focus saved.`);
                  }}
                  className="px-2.5 py-1 text-[10px] font-bold rounded-lg bg-orange-600/10 text-orange-400 border border-orange-500/25 hover:bg-orange-600 hover:text-white transition cursor-pointer"
                >
                  Log Workout
                </button>
              </div>
            ))}
          </div>

          <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl p-3.5 text-[11px] text-orange-400 font-medium flex items-start gap-2 leading-relaxed">
            <Zap className="w-4 h-4 text-orange-400 flex-shrink-0" />
            <span>Target: Complete at least <b>{targetWorkouts || 3}</b> physical exercise sessions this week to build core endurance and stamina.</span>
          </div>
        </section>
      </div>
    </div>
  );
}
