import { useEffect, useState } from 'react'
import { useSimStore } from '../simStore.js'
import './MentorRobotIcon.css'

/**
 * Animated robot emoji (🤖) icon for the AI Medical Mentor button.
 * Fits inside the existing 38×38px .icon-btn container and reacts to
 * real AI Mentor activity states (idle, listening, thinking, speaking, completed).
 */
export default function MentorRobotIcon() {
  const activity = useSimStore((s) => s.mentorActivity)
  const completedSeq = useSimStore((s) => s.mentorCompletedSeq)
  const [justCompleted, setJustCompleted] = useState(false)

  useEffect(() => {
    if (!completedSeq) return
    setJustCompleted(true)
    const timer = setTimeout(() => setJustCompleted(false), 680)
    return () => clearTimeout(timer)
  }, [completedSeq])

  return (
    <span
      className={`mentor-robot is-${activity} ${justCompleted ? 'is-completed' : ''}`}
      aria-hidden="true"
    >
      <span className="mentor-robot-glow" />
      {activity === 'listening' && <span className="mentor-robot-ring" />}
      <span className="mentor-robot-emoji">🤖</span>
      {activity === 'thinking' && (
        <span className="mentor-robot-dots">
          <i /><i /><i />
        </span>
      )}
    </span>
  )
}
