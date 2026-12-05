import { create } from 'zustand'
import { AUTOPILOT_SCENES } from './scenes.js'
import { autopilotNarrator } from './autopilotNarrator.js'

export const useAutopilot = create((set, get) => ({
  active: false,
  paused: false,
  muted: false,
  subtitlesOn: true,
  sceneIndex: 0,
  totalScenes: AUTOPILOT_SCENES.length,
  status: 'idle', // 'idle' | 'waiting-ready' | 'narrating' | 'paused' | 'completed'
  liveSubtitle: '',
  activeOrganKey: null,
  completedScenes: [],
  errors: [],

  start: () => {
    set({
      active: true,
      paused: false,
      sceneIndex: 0,
      status: 'narrating',
      liveSubtitle: AUTOPILOT_SCENES[0]?.narration ?? '',
      activeOrganKey: null,
      completedScenes: [],
      errors: [],
    })
  },

  exit: () => {
    autopilotNarrator.stop()
    set({
      active: false,
      paused: false,
      status: 'idle',
      liveSubtitle: '',
      activeOrganKey: null,
    })
  },

  pause: () => {
    if (!get().active || get().paused) return
    autopilotNarrator.pause()
    set({ paused: true, status: 'paused' })
  },

  resume: () => {
    if (!get().active || !get().paused) return
    autopilotNarrator.resume()
    set({ paused: false, status: 'narrating' })
  },

  togglePause: () => {
    get().paused ? get().resume() : get().pause()
  },

  nextScene: () => {
    const { sceneIndex, totalScenes, active } = get()
    if (!active) return
    if (sceneIndex >= totalScenes - 1) {
      get().exit()
      return
    }
    const nextIdx = sceneIndex + 1
    set({
      sceneIndex: nextIdx,
      paused: false,
      status: 'narrating',
      liveSubtitle: AUTOPILOT_SCENES[nextIdx]?.narration ?? '',
      activeOrganKey: null,
    })
  },

  prevScene: () => {
    const { sceneIndex, active } = get()
    if (!active) return
    const prevIdx = Math.max(0, sceneIndex - 1)
    set({
      sceneIndex: prevIdx,
      paused: false,
      status: 'narrating',
      liveSubtitle: AUTOPILOT_SCENES[prevIdx]?.narration ?? '',
      activeOrganKey: null,
    })
  },

  restart: () => {
    set({
      active: true,
      paused: false,
      sceneIndex: 0,
      status: 'narrating',
      liveSubtitle: AUTOPILOT_SCENES[0]?.narration ?? '',
      activeOrganKey: null,
      completedScenes: [],
      errors: [],
    })
  },

  toggleMute: () => {
    const nextMuted = !get().muted
    autopilotNarrator.setMuted(nextMuted)
    set({ muted: nextMuted })
  },

  toggleSubtitles: () => set((s) => ({ subtitlesOn: !s.subtitlesOn })),
  setStatus: (status) => set({ status }),
  setLiveSubtitle: (liveSubtitle) => set({ liveSubtitle }),
  setActiveOrganKey: (activeOrganKey) => set({ activeOrganKey }),
  markSceneCompleted: (sceneId) =>
    set((s) => ({
      completedScenes: s.completedScenes.includes(sceneId)
        ? s.completedScenes
        : [...s.completedScenes, sceneId],
    })),
  recordError: (sceneId, message) =>
    set((s) => ({
      errors: [...s.errors, { sceneId, message, at: new Date().toISOString() }],
    })),
}))
