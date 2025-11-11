import React, { useEffect, useState, useMemo, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './GoalSelection.css';
import AIAgent from '../AIAgent/AIAgent';
import { useAuth } from '../../contexts/AuthContext';
import { FaRobot } from 'react-icons/fa';
import axios from 'axios';
import { getUserPlan, setCurrentPlan, saveCurrentPlan } from '../../services/userPlanService';
import { getNotes, createNote, updateNote, deleteNote } from '../../services/noteService';

// Helper: sample N random unique items
const sampleArray = (arr, n, keyFn = (x) => x) => {
  if (!Array.isArray(arr) || arr.length === 0) return [];
  const pool = [...arr];
  const res = [];
  const seen = new Set();
  const target = Math.min(n, pool.length);
  while (res.length < target && pool.length > 0) {
    const idx = Math.floor(Math.random() * pool.length);
    const item = pool[idx];
    const key = keyFn(item);
    if (!seen.has(key)) {
      res.push(item);
      seen.add(key);
    }
    pool.splice(idx, 1);
  }
  return res;
};

// Normalization helpers
const normalize = (s) => (s || '').toString().trim().toLowerCase();
const contains = (s, needle) => normalize(s).includes(normalize(needle));

// Derive a primary focus label for a day
const getPrimaryFocusLabel = (day) => {
  const focusList = [
    ...(Array.isArray(day?.focus) ? day.focus : []),
    ...(Array.isArray(day?.muscleAreas) ? day.muscleAreas : [])
  ];
  if (focusList.some(f => contains(f, 'chest'))) return 'Chest';
  if (focusList.length > 0) return focusList[0];
  return 'Focus';
};

// Build visible workouts using per-submuscle selection per focus area
const buildVisibleWorkoutsStrict = (day) => {
  const workouts = Array.isArray(day?.workouts) ? day.workouts : [];
  const allExercises = workouts.flatMap(w => Array.isArray(w.exercises) ? w.exercises : []);
  const areas = getFocusAreasList(day);

  const filtered = filterByFocusAreas(allExercises, areas);
  const selected = selectBySubmusclePerFocus(filtered, areas);
  return orderByFocusAreas(selected, areas);
};

// Goal-based sets/reps text resolver (prefer setsAndReps string fields from splits)
const goalSetsRepsForExercise = (ex, goalType) => {
  if (!ex) return '';
  const gt = (goalType || '').toLowerCase();
  const goalKey = gt.includes('bulk') ? 'bulk'
    : gt.includes('cut') ? 'cut'
    : (gt.includes('recomp') || gt.includes('recomposition')) ? 'recompose'
    : gt.includes('maintain') ? 'maintain'
    : gt;

  const sar = ex.setsAndReps;
  if (sar && typeof sar === 'object') {
    // Prefer string values like sar.bulk / sar.cut / sar.recompose
    const direct = sar[goalKey];
    if (typeof direct === 'string' && direct.trim().length > 0) return direct.trim();
    // Try common alternates for recomposition
    const altKeys = ['recomposition', 'recomp', 'recompose', 'bulk', 'cut', 'maintain'];
    for (const k of altKeys) {
      const v = sar[k];
      if (k !== goalKey && typeof v === 'string' && v.trim().length > 0 && (goalKey.startsWith('recomp') ? k.includes('recomp') : k === goalKey)) {
        return v.trim();
      }
    }
    // Fallback: numeric sets/reps inside setsAndReps
    if (typeof sar.sets === 'number' || typeof sar.reps === 'number') {
      const sets = sar.sets ?? '';
      const reps = sar.reps ?? '';
      return `${sets}${reps ? ` x ${reps}` : ''}`.trim();
    }
  }

  // Fallback: goalConfigs with numeric sets/reps
  const cfgEntry = Object.entries(ex.goalConfigs || {}).find(([k]) => k.toLowerCase() === goalKey || (goalKey === 'recompose' && k.toLowerCase().includes('recomp')));
  if (cfgEntry && cfgEntry[1]) {
    const v = cfgEntry[1];
    if (v.sets || v.reps) {
      const sets = v.sets ?? '';
      const reps = v.reps ?? '';
      return `${sets}${reps ? ` x ${reps}` : ''}`.trim();
    }
  }

  // Fallback: top-level numeric sets/reps
  if ((typeof ex.sets === 'number') || (typeof ex.reps === 'number')) {
    const sets = ex.sets ?? '';
    const reps = ex.reps ?? '';
    return `${sets}${reps ? ` x ${reps}` : ''}`.trim();
  }
  return '';
};

// Extract dropdown options for sub-muscles present in this day
const extractSubMuscleOptions = (day) => {
  const opts = new Set();
  const exs = (Array.isArray(day?.workouts) ? day.workouts : []).flatMap(w => Array.isArray(w.exercises) ? w.exercises : []);
  exs.forEach(ex => {
    const t = normalize(ex?.targetMuscle || '');
    const n = normalize(ex?.workoutName || '');
    if (t.includes('chest') || n.includes('chest')) {
      if (t.includes('upper') || n.includes('upper')) opts.add('Upper Chest');
      if ((t.includes('middle') || t.includes('mid')) || (n.includes('middle') || n.includes('mid'))) opts.add('Middle Chest');
      if (t.includes('lower') || n.includes('lower')) opts.add('Lower Chest');
    }
    // Abs/Core submuscle options
    if (t.includes('abdom') || t.includes('abs') || t.includes('core') || t.includes('oblique') || n.includes('crunch') || n.includes('leg raise') || n.includes('russian twist')) {
      if ((t.includes('abdom') && !t.includes('lower')) || n.includes('crunch')) opts.add('Upper Abs');
      if (t.includes('lower abdom') || n.includes('leg raise')) opts.add('Lower Abs');
      if (t.includes('oblique') || n.includes('russian twist')) opts.add('Obliques');
    }
    if (ex?.targetMuscle) opts.add(ex.targetMuscle);
  });
  return ['All', ...Array.from(opts)];
};

// Derive expected number of days from splitType like '3-day'
const expectedDaysFromSplitType = (splitType) => {
  const match = String(splitType || '').match(/\d+/);
  return match ? Math.max(1, Number(match[0])) : null;
};

// Deduplicate days by label or focus, keeping first occurrences up to optional limit
function dayDedupKey(day, idx) {
  const label = day?.day || day?.dayLabel;
  const focus = getMultiFocusLabel(day);
  const base = label ? normalize(label) : normalize(focus);
  return base || `day-${idx}`;
}
function uniqueDaysByLabelOrFocus(days, limit) {
  const res = [];
  const seen = new Set();
  if (!Array.isArray(days)) return res;
  for (let i = 0; i < days.length; i++) {
    const d = days[i];
    const key = dayDedupKey(d, i);
    if (!seen.has(key)) {
      seen.add(key);
      res.push(d);
      if (limit && res.length >= limit) break;
    }
  }
  return res;
}

const GoalSelection = ({ type, isAI }) => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [mySplit, setMySplit] = useState(null);
  const [leftAnswer, setLeftAnswer] = useState('');
  const [rightAnswer, setRightAnswer] = useState('');
  const [goalType, setGoalType] = useState('Bulk');
  const [expanded, setExpanded] = useState({});
  const [visibleByDay, setVisibleByDay] = useState({});
  const [regenVersion, setRegenVersion] = useState(0);
  const [subFilterByDay, setSubFilterByDay] = useState({});
  const [isPlanSaved, setIsPlanSaved] = useState(false);
  const [savedFallbackPlan, setSavedFallbackPlan] = useState(null);
  const [showSavedBadge, setShowSavedBadge] = useState(false);
  // Yoga, Diet, and Notes UI state
  const [yogaOpen, setYogaOpen] = useState(false);
  const [dietOpen, setDietOpen] = useState(false);
  const [yogaCategory, setYogaCategory] = useState(null);
  const [dietPlan, setDietPlan] = useState(null);
  const [notesOpen, setNotesOpen] = useState(true);
  const [notes, setNotes] = useState([]);
  const [notesLoading, setNotesLoading] = useState(false);
  const [notesError, setNotesError] = useState('');
  const [noteText, setNoteText] = useState('');
  const [noteSearch, setNoteSearch] = useState('');
  const autoLockInitialRef = useRef(true);
  const savedKey = useMemo(() => {
    const uid = (currentUser && (currentUser.uid || currentUser.id)) || 'guest';
    const splitKey = (mySplit && (mySplit.splitType || mySplit._id)) || 'default';
    const gk = (goalType || 'goal').toLowerCase();
    return `goalSelection_saved_${uid}_${splitKey}_${gk}`;
  }, [currentUser, mySplit?.splitType, mySplit?._id, goalType]);
  const currentKey = useMemo(() => {
    const uid = (currentUser && (currentUser.uid || currentUser.id)) || 'guest';
    const splitKey = (mySplit && (mySplit.splitType || mySplit._id)) || 'default';
    const gk = (goalType || 'goal').toLowerCase();
    return `goalSelection_current_${uid}_${splitKey}_${gk}`;
  }, [currentUser, mySplit?.splitType, mySplit?._id, goalType]);

  const usingGenerated = useMemo(() => {
    const hasSplitDays = Array.isArray(mySplit?.split?.days) && mySplit.split.days.length > 0;
    const hasGenerated = Array.isArray(mySplit?.generatedDailyWorkouts) && mySplit.generatedDailyWorkouts.length > 0;
    return !hasSplitDays && hasGenerated;
  }, [mySplit?.split?.days, mySplit?.generatedDailyWorkouts]);

  const toggleExpanded = (dayIdx, exKey) => {
    const key = `${dayIdx}:${normalize(exKey)}`;
    setExpanded(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Wellness panels: yoga and diet options
  const yogaOptions = useMemo(() => [
    { key: 'stress', title: 'Stress Relief', desc: 'Gentle flows to decompress' },
    { key: 'flexibility', title: 'Flexibility', desc: 'Improve range of motion' },
    { key: 'weight', title: 'Weight Loss', desc: 'Fat-burning sequences' },
    { key: 'back', title: 'Back Pain', desc: 'Relieve and strengthen back' },
    { key: 'morning', title: 'Morning Energy', desc: 'Energizing start of day' },
    { key: 'sleep', title: 'Sleep', desc: 'Wind down for better sleep' },
    { key: 'prenatal', title: 'Prenatal', desc: 'Safe routines for pregnancy' },
    { key: 'senior', title: 'Senior-Friendly', desc: 'Low-impact, joint-friendly' },
  ], []);

  const dietPlans = useMemo(() => [
    'Balanced', 'High-Protein', 'Keto', 'Vegetarian', 'Vegan', 'Mediterranean', 'Low-Carb'
  ], []);

  const dietSamples = useMemo(() => ({
    Balanced: ['Oats with fruit', 'Grilled chicken + quinoa', 'Greek yogurt + nuts', 'Salmon + veggies'],
    'High-Protein': ['Egg scramble', 'Turkey bowl', 'Cottage cheese snack', 'Steak + greens'],
    Keto: ['Avocado omelet', 'Chicken caesar salad', 'Cheese + olives', 'Zucchini noodles + pesto'],
    Vegetarian: ['Chia pudding', 'Lentil curry + rice', 'Hummus + carrots', 'Tofu stir-fry'],
    Vegan: ['Smoothie bowl', 'Chickpea salad', 'Apple + peanut butter', 'Tempeh + veggies'],
    Mediterranean: ['Yogurt + berries', 'Tuna + olive oil salad', 'Nuts + fruit', 'Whole-grain pasta + veggies'],
    'Low-Carb': ['Eggs + greens', 'Bun-less burger + salad', 'Cheese + almonds', 'Fish + asparagus'],
  }), []);

  // Notes: load, create, and search
  const loadNotes = async () => {
    setNotesLoading(true);
    setNotesError('');
    try {
      const data = await getNotes();
      setNotes(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error('Failed to load notes:', e);
      setNotesError('Failed to load notes');
    } finally {
      setNotesLoading(false);
    }
  };

  useEffect(() => {
    loadNotes();
  }, [currentUser]);

  const handleCreateNote = async () => {
    const t = (noteText || '').trim();
    if (!t) return;
    try {
      const created = await createNote({ text: t });
      setNotes(prev => [created, ...prev]);
      setNoteText('');
    } catch (e) {
      console.error('Failed to create note:', e);
      setNotesError('Failed to create note');
    }
  };

  const filteredNotes = useMemo(() => {
    const q = (noteSearch || '').trim().toLowerCase();
    if (!q) return notes;
    return notes.filter(n => (n?.text || '').toLowerCase().includes(q));
  }, [noteSearch, notes]);

  const regenerateVisibleWorkouts = () => {
    if (Array.isArray(mySplit?.split?.days) && mySplit.split.days.length > 0) {
      const map = {};
      const expected = expectedDaysFromSplitType(mySplit?.splitType);
      const daysToUse = uniqueDaysByLabelOrFocus(mySplit.split.days, expected || undefined);
      daysToUse.forEach((d, idx) => {
        map[idx] = buildVisibleWorkoutsStrict(d);
      });
      setVisibleByDay(map);
      try {
        localStorage.setItem(currentKey, JSON.stringify({ visibleByDay: map }));
      } catch (e) {
        console.error('Failed to persist current workout plan:', e);
      }
      // Push to server as the new current plan (unsaved)
      try {
        setCurrentPlan({ plan: { type: 'split', visibleByDay: map }, goalType });
      } catch (e) {
        console.error('Failed to set current plan on server:', e);
      }
      // For very first generation, mark saved state based on whether a saved plan exists
      if (autoLockInitialRef.current && regenVersion === 0) {
        const savedRaw = localStorage.getItem(savedKey);
        setIsPlanSaved(!!savedRaw);
        autoLockInitialRef.current = false;
      }
    }
  };

  const handleRegenerate = async () => {
    try {
      setRegenVersion(v => v + 1);
      setIsPlanSaved(false);
      setShowSavedBadge(false);

      if (usingGenerated) {
        // Regenerate server-generated plan and set as current (unsaved)
        const headers = { 'x-auth-token': localStorage.getItem('token') };
        const res = await axios.get('/api/splits/my/68dbf610c6ca21b3aed485f8', { headers });
        const refreshed = res.data;
        setSavedFallbackPlan(null); // show the fresh unsaved version in UI
        setMySplit(refreshed);
        try {
          localStorage.setItem(currentKey, JSON.stringify({ fallbackDailyPlan: refreshed.generatedDailyWorkouts }));
        } catch (e) {}
        try {
          await setCurrentPlan({ plan: { type: 'fallback', generatedDailyWorkouts: refreshed.generatedDailyWorkouts }, goalType });
        } catch (e) {
          console.error('Failed to set regenerated current plan on server:', e);
        }
      } else {
        regenerateVisibleWorkouts();
      }
    } catch (e) {
      console.error('Regenerate error:', e);
    }
  };

  useEffect(() => {
    let isMounted = true;
    const hydrate = async () => {
      // 1) Try fetching from server first
      try {
        const data = await getUserPlan();
        if (!isMounted) return;
        if (data && (data.current || data.saved)) {
          if (data.current) {
            if (data.current.visibleByDay) {
              setVisibleByDay(data.current.visibleByDay);
              try { localStorage.setItem(currentKey, JSON.stringify({ visibleByDay: data.current.visibleByDay })); } catch (e) {}
            } else if (data.current.fallbackDailyPlan || data.current.generatedDailyWorkouts) {
              const f = data.current.fallbackDailyPlan || data.current.generatedDailyWorkouts;
              setSavedFallbackPlan(f);
              try { localStorage.setItem(currentKey, JSON.stringify({ fallbackDailyPlan: f })); } catch (e) {}
            }
          } else if (data.saved) {
            try {
              if (data.saved.visibleByDay) localStorage.setItem(savedKey, JSON.stringify({ visibleByDay: data.saved.visibleByDay }));
              else if (data.saved.fallbackDailyPlan || data.saved.generatedDailyWorkouts) localStorage.setItem(savedKey, JSON.stringify({ fallbackDailyPlan: data.saved.fallbackDailyPlan || data.saved.generatedDailyWorkouts }));
            } catch (e) {}
          }
          // Treat presence of any saved plan as locked/saved
          setIsPlanSaved(!!data.saved);
          return; // Done hydrating from server
        }
      } catch (e) {
        console.warn('User plan fetch failed; falling back to localStorage:', e?.message || e);
      }

      // 2) Fallback to localStorage if server has no plan
      try {
        const currentRaw = localStorage.getItem(currentKey);
        const savedRaw = localStorage.getItem(savedKey);
        if (currentRaw) {
          const parsed = JSON.parse(currentRaw);
          if (parsed.visibleByDay) {
            setVisibleByDay(parsed.visibleByDay);
          } else if (parsed.fallbackDailyPlan) {
            setSavedFallbackPlan(parsed.fallbackDailyPlan);
          }
          setIsPlanSaved(!!savedRaw && savedRaw === currentRaw);
        } else if (savedRaw) {
          const parsedSaved = JSON.parse(savedRaw);
          if (parsedSaved.visibleByDay) {
            setVisibleByDay(parsedSaved.visibleByDay);
          } else if (parsedSaved.fallbackDailyPlan) {
            setSavedFallbackPlan(parsedSaved.fallbackDailyPlan);
          }
          // Mirror saved into current to keep stable across refreshes
          localStorage.setItem(currentKey, savedRaw);
          setIsPlanSaved(true);
        }
      } catch (e) {
        console.error('Failed to hydrate workout plan:', e);
      }
    };

    hydrate();
    return () => { isMounted = false; };
  }, [currentKey, savedKey]);

  // Auto-generate visibleByDay for split days if empty
  useEffect(() => {
    if (!usingGenerated && Array.isArray(mySplit?.split?.days) && mySplit.split.days.length > 0) {
      const keys = Object.keys(visibleByDay || {});
      if (keys.length === 0) {
        const map = {};
        const expected = expectedDaysFromSplitType(mySplit?.splitType);
        const daysToUse = uniqueDaysByLabelOrFocus(mySplit.split.days, expected || undefined);
        daysToUse.forEach((d, idx) => {
          map[idx] = buildVisibleWorkoutsStrict(d);
        });
        setVisibleByDay(map);
        try {
          localStorage.setItem(currentKey, JSON.stringify({ visibleByDay: map }));
        } catch (e) {}
      }
    }
  }, [usingGenerated, mySplit?.split?.days]);

  // Auto-save the very first split-based plan to the collection
  useEffect(() => {
    const doAutoSaveSplit = async () => {
      if (usingGenerated) return;
      if (!Array.isArray(mySplit?.split?.days) || mySplit.split.days.length === 0) return;
      const keys = Object.keys(visibleByDay || {});
      if (keys.length === 0) return; // wait until visibleByDay is built
      if (regenVersion !== 0) return; // only on first build
      if (isPlanSaved) return; // respect existing saved plan
      if (!autoLockInitialRef.current) return;

      try {
        await setCurrentPlan({ plan: { type: 'split', visibleByDay }, goalType });
        await saveCurrentPlan({ plan: { type: 'split', visibleByDay }, goalType });
        try {
          localStorage.setItem(currentKey, JSON.stringify({ visibleByDay }));
          localStorage.setItem(savedKey, JSON.stringify({ visibleByDay }));
        } catch (e) {}
        setIsPlanSaved(true);
        setShowSavedBadge(true);
        setTimeout(() => setShowSavedBadge(false), 2000);
      } catch (e) {
        console.error('Auto-save of initial split plan failed:', e);
      } finally {
        autoLockInitialRef.current = false;
      }
    };

    doAutoSaveSplit();
  }, [usingGenerated, mySplit?.split?.days, visibleByDay, regenVersion, isPlanSaved, goalType, currentKey, savedKey]);

  // Auto-save the very first generated plan to the collection
  useEffect(() => {
    const doAutoSave = async () => {
      if (!usingGenerated) return;
      if (!mySplit?.generatedDailyWorkouts || mySplit.generatedDailyWorkouts.length === 0) return;
      if (regenVersion !== 0) return; // only on first generation
      if (isPlanSaved) return; // respect existing saved plan
      if (!autoLockInitialRef.current) return;

      // Set as current and save/lock
      await setCurrentPlan({ plan: { type: 'fallback', generatedDailyWorkouts: mySplit.generatedDailyWorkouts }, goalType });
      await saveCurrentPlan({ plan: { type: 'fallback', generatedDailyWorkouts: mySplit.generatedDailyWorkouts }, goalType });
      try {
        localStorage.setItem(currentKey, JSON.stringify({ fallbackDailyPlan: mySplit.generatedDailyWorkouts }));
        localStorage.setItem(savedKey, JSON.stringify({ fallbackDailyPlan: mySplit.generatedDailyWorkouts }));
      } catch (e) {}
      setIsPlanSaved(true);
      setSavedFallbackPlan(mySplit.generatedDailyWorkouts);
      setShowSavedBadge(true);
      setTimeout(() => setShowSavedBadge(false), 2000);
      // Persist saved plan to server (fallback plan)
      try {
        // Mirror both current and saved on server to keep them aligned
        setCurrentPlan({ plan: { type: 'fallback', generatedDailyWorkouts: mySplit.generatedDailyWorkouts }, goalType });
        saveCurrentPlan({ plan: { type: 'fallback', generatedDailyWorkouts: mySplit.generatedDailyWorkouts }, goalType });
      } catch (e) { console.error('Failed to save fallback plan on server:', e); }
  };

    doAutoSave()
      .catch((e) => {
        console.error('Auto-save of initial generated plan failed:', e);
      })
      .finally(() => {
        autoLockInitialRef.current = false;
      });
  }, [usingGenerated, mySplit?.generatedDailyWorkouts, regenVersion, isPlanSaved, goalType, currentKey, savedKey]);

  const handleSavePlan = () => {
    try {
      if (usingGenerated && Array.isArray(mySplit?.generatedDailyWorkouts) && mySplit.generatedDailyWorkouts.length > 0) {
        const payload = JSON.stringify({ fallbackDailyPlan: mySplit.generatedDailyWorkouts });
        localStorage.setItem(currentKey, payload);
        localStorage.setItem(savedKey, payload);
        setIsPlanSaved(true);
        setSavedFallbackPlan(mySplit.generatedDailyWorkouts);
        setShowSavedBadge(true);
        setTimeout(() => setShowSavedBadge(false), 2000);
        // Persist saved plan to server (fallback plan)
        try {
          // Mirror both current and saved on server to keep them aligned
          setCurrentPlan({ plan: { type: 'fallback', generatedDailyWorkouts: mySplit.generatedDailyWorkouts }, goalType });
          saveCurrentPlan({ plan: { type: 'fallback', generatedDailyWorkouts: mySplit.generatedDailyWorkouts }, goalType });
        } catch (e) { console.error('Failed to save fallback plan on server:', e); }
      } else if (Array.isArray(mySplit?.split?.days) && mySplit.split.days.length > 0) {
         const payload = JSON.stringify({ visibleByDay });
         localStorage.setItem(currentKey, payload);
         localStorage.setItem(savedKey, payload);
         setIsPlanSaved(true);
         setShowSavedBadge(true);
         setTimeout(() => setShowSavedBadge(false), 2000);
         // Persist saved plan to server
        try {
          setCurrentPlan({ plan: { type: 'split', visibleByDay }, goalType });
          saveCurrentPlan({ plan: { type: 'split', visibleByDay }, goalType });
        } catch (e) { console.error('Failed to save plan on server:', e); }
      }
    } catch (e) {
      console.error('Failed to save workout plan:', e);
    }
  };


  // Helper to format different answer types to a string
  const formatAnswer = (val) => {
    if (val === null || val === undefined) return '';
    if (Array.isArray(val)) return val.join(', ');
    if (typeof val === 'object') return JSON.stringify(val);
    if (typeof val === 'boolean') return val ? 'Yes' : 'No';
    return String(val);
  };

  useEffect(() => {
    if (!type && currentUser) {
      setLoading(true);
      setError(null);
      const headers = { 'x-auth-token': localStorage.getItem('token') };
      axios.get('/api/splits/my/68dbf610c6ca21b3aed485f8', { headers })
        .then(res => setMySplit(res.data))
        .catch(err => setError(err?.response?.data?.message || err.message))
        .finally(() => setLoading(false));
      axios.get('/api/auth/me', { headers })
        .then(res => {
          const answers = Array.isArray(res.data?.answers) ? res.data.answers : [];
          const left = answers.find(a => String(a.questionId) === '68dbf610c6ca21b3aed485eb');
          const right = answers.find(a => String(a.questionId) === '68dbf610c6ca21b3aed485ef');
          setLeftAnswer(formatAnswer(left?.answer));
          setRightAnswer(formatAnswer(right?.answer));
          if (res.data?.goal) setGoalType(res.data.goal);
        })
        .catch(err => {
          console.error('Failed to fetch user answers:', err);
        });
    }
  }, [type, currentUser]);

  // Derive goalType from the onboarding answer (questionId: 68dbf610c6ca21b3aed485eb)
  useEffect(() => {
    const txt = normalize(leftAnswer);
    if (txt) {
      if (txt.includes('bulk')) setGoalType('Bulk');
      else if (txt.includes('cut')) setGoalType('Cut');
      else if (txt.includes('recomp') || txt.includes('recomposition')) setGoalType('Recomposition');
      else if (txt.includes('maintain')) setGoalType('Maintain');
    }
  }, [leftAnswer]);

  if (type) {
    // If specific type is provided, show plan details
    console.log(`Loading ${type} plan, AI Recommended: ${isAI ? 'Yes' : 'No'}`);
    // In a real implementation, we would fetch the plan details here
  }

  // AI chatbot assistance handler
  const handleChatbotAssist = (message) => {
    console.log('Chatbot assistance in goal selection:', message);
    // Additional logic can be added here based on chatbot responses
  };

  if (!currentUser) {
    return (
      <div className="goal-selection-container">
        <h2>Select Your Fitness Goal</h2>
        <p>Please log in to access your fitness goals.</p>
        <div className="login-prompt">
          <Link to="/login" className="login-btn">Login</Link>
          <Link to="/signup" className="signup-btn">Sign Up</Link>
        </div>
      </div>
    );
  }

  // Render plan details if type is provided
  if (type) {
    const planTypes = {
      cut: {
        title: "Cut Body Plan",
        description: "Focus on fat loss while preserving muscle mass with our cutting program.",
        className: "cut-body",
        buttonClass: isAI ? "cut-button-ai" : "cut-button"
      },
      bulk: {
        title: "Bulk Body Plan",
        description: "Build muscle mass and strength with our bulking program.",
        className: "bulk-body",
        buttonClass: isAI ? "bulk-button-ai" : "bulk-button"
      },
      recomposition: {
        title: "Recomposition Plan",
        description: "Achieve simultaneous muscle growth and fat loss with our body recomposition program.",
        className: "recomposition",
        buttonClass: isAI ? "recomposition-button-ai" : "recomposition-button"
      }
    };

    const plan = planTypes[type];
    
    return (
      <div className="goal-selection-container">
        <h2>{plan.title} - {isAI ? "AI Recommended" : "Standard Plan"}</h2>
        <div className="plan-details">
          <div className="plan-image">
            <FaRobot size={120} className="program-image" style={{ color: '#667eea' }} />
          </div>
          <div className="plan-content">
            <h3>{isAI ? "Personalized AI Recommendation" : "Standard Program"}</h3>
            <p>{plan.description}</p>
            <div className="plan-features">
              <h4>Program Features:</h4>
              <ul>
                <li>{isAI ? "AI-customized workout schedule based on your profile" : "Pre-designed workout schedule"}</li>
                <li>{isAI ? "Personalized nutrition recommendations" : "General nutrition guidelines"}</li>
                <li>{isAI ? "Adaptive progression based on your feedback" : "Standard progression model"}</li>
                <li>Weekly workout plans</li>
                <li>Exercise demonstration videos</li>
              </ul>
            </div>
            <button className={`workout-program-button ${plan.buttonClass}`}>
              Start Your {isAI ? "AI" : "Standard"} Plan
            </button>
            <button className="back-button" onClick={() => navigate('/goals')}>
              Back to Goals
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Render goal selection if no type is provided
  return (
    <div className="goal-selection-container">
      <h2>User Preferred Fitness Goal</h2>

      {/* Main content container with new styling */}
      <div className="goal-selection-content-container">
        {/* Top answers row */}
        <div className="answers-row">
          <div className="answer-box answer-left">
            <div className="answer-label">Goal Type</div>
            <div className="answer-value">{leftAnswer || 'Not answered'}</div>
          </div>
          <div className="answer-box answer-right">
            <div className="answer-label">Level</div>
            <div className="answer-value">{rightAnswer || 'Not answered'}</div>
          </div>
        </div>

      {loading && <p>Loading your split...</p>}
      {error && <p style={{ color: 'red' }}>Error: {error}</p>}
      {mySplit && (
        <>
          {/* Goal subtitle removed per request */}
          <div className="workout-programs-section">
            <div className="workout-program-container">
              <div className="workout-program-content">
                <h3>Workout Split: {mySplit.splitType}</h3>
                <p>Days overview based on your onboarding answer.</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '12px 0 20px' }}>
                  <button
                    onClick={handleRegenerate}
                    className="regenerate-plan"
                    title="Regenerate a fresh plan preview"
                  >
                    Regenerate
                  </button>
                  <button
                    onClick={handleSavePlan}
                    className="save-plan"
                    title={isPlanSaved ? 'Plan is saved' : 'Save current plan'}
                  >
                    Save
                  </button>
                  {showSavedBadge && (
                    <span className="saved-notification">
                      Plan saved!
                    </span>
                  )}
                </div>
                <div>
                  {usingGenerated ? (
                    (Array.isArray(savedFallbackPlan) ? savedFallbackPlan : mySplit.generatedDailyWorkouts).map((d, idx) => (
                      <div key={idx} style={{ marginBottom: '1rem', padding: '1rem', borderRadius: '8px', background: '#131313', border: '2px solid #c5191919', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                          <h4 style={{ margin: 0, color: '#dcdfdfe9' }}>{d.day || `Day ${idx + 1}`}</h4>
                          {(Array.isArray(d.muscleAreas) && d.muscleAreas.length > 0 || Array.isArray(d.focus) && d.focus.length > 0) && (
                            <span style={{ color: '#dcdfdfe9', fontWeight: 600 }}>Focus: {getMultiFocusLabel(d)}</span>
                          )}
                        </div>
                        {(Array.isArray(getDayExercises(d)) && getDayExercises(d).length > 0) && (
                          <ul style={{ marginTop: '0.75rem' }}>
                            {orderByFocusAreas(selectBySubmusclePerFocus(filterByFocusAreas(getDayExercises(d), getFocusAreasList(d)), getFocusAreasList(d)), getFocusAreasList(d)).map((ex, exIdx) => {
                              const exKey = ex.workoutName || `${exIdx}`;
                              const isOpen = !!expanded[`${idx}:${normalize(exKey)}`];
                              const sr = goalSetsRepsForExercise(ex, goalType);
                              return (
                                <li key={exIdx} style={{ color: '#dcdfdfe9', listStyle: 'none', marginBottom: '0.75rem' }}>
                                  <div
                                    role="button"
                                    onClick={() => toggleExpanded(idx, exKey)}
                                    style={{ cursor: 'pointer', fontWeight: 600, fontSize: '1.1rem' }}
                                  >
                                    {ex.workoutName || ex.name}
                                    {sr && (
                                      <span style={{ marginLeft: '8px', color: '#e74c3c', fontWeight: 600 }}>
                                        ({sr})
                                      </span>
                                    )}
                                  </div>
                                  {isOpen && (
                                    <div style={{ marginTop: '0.35rem' }}>
                                      {sr && (
                                        <div style={{ color: '#e74c3c', fontWeight: 600 }}>Sets/Reps: {sr}</div>
                                      )}
                                      {ex.targetMuscle && (
                                        <div style={{ marginTop: '0.25rem', color: '#dcdfdfe9' }}>Target: {ex.targetMuscle}</div>
                                      )}
                                      {(ex.steps || ex.description) && (
                                        <div style={{ color: '#dcdfdfe9' }}>Steps: {ex.steps || ex.description}</div>
                                      )}
                                      <div style={{ marginTop: '0.5rem', height: '180px', background: 'transparent', border: '1px dashed #c5191919', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        {ex.gifLink ? (
                                          <img src={ex.gifLink} alt={ex.name || ex.workoutName} style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: '6px' }} />
                                        ) : (
                                          <span style={{ color: '#dcdfdfe9' }}>GIF/Video</span>
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>
                    ))
                  ) : (
                    Array.isArray(mySplit?.split?.days) && mySplit.split.days.length > 0 ? (
                      uniqueDaysByLabelOrFocus(mySplit.split.days, expectedDaysFromSplitType(mySplit?.splitType) || undefined).map((d, idx) => {
                        const visible = Array.isArray(visibleByDay[idx]) ? visibleByDay[idx] : [];
                        const focusLabel = getPrimaryFocusLabel(d);
                        const subOptions = extractSubMuscleOptions(d);
                        const selectedSub = subFilterByDay[idx] || 'All';
                        const filtered = (selectedSub && selectedSub !== 'All') ? visible.filter(ex => contains(ex?.targetMuscle, selectedSub) || contains(ex?.workoutName, selectedSub)) : visible;
                        return (
                          <div key={idx} style={{ marginBottom: '1rem', padding: '1rem', borderRadius: '8px', background: '#131313', border: '2px solid #c5191919', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                              <h4 style={{ margin: 0, color: '#dcdfdfe9' }}>{d.day || d.dayLabel || `Day ${idx + 1}`}</h4>
                              <span style={{ color: '#dcdfdfe9', fontWeight: 600 }}>Focus: {getMultiFocusLabel(d)}</span>
                            </div>
                            <div style={{ marginTop: '0.5rem' }}>
                              <label style={{ marginRight: '0.5rem', color: '#dcdfdfe9' }}>Sub-muscle:</label>
                              <select value={selectedSub} onChange={(e) => setSubFilterByDay(prev => ({ ...prev, [idx]: e.target.value }))} style={{ background: '#c5191919', color: 'white', border: '1px solid #c51919', borderRadius: '4px', padding: '4px 8px' }}>
                                {subOptions.map(opt => (
                                  <option key={opt} value={opt} style={{ background: '#131313', color: 'white' }}>{opt}</option>
                                ))}
                              </select>
                            </div>
                            {filtered.length > 0 && (
                              <ul style={{ marginTop: '0.75rem' }}>
                                {filtered.map((ex, exIdx) => {
                                   const exKey = ex.workoutName || `${exIdx}`;
                                   const isOpen = !!expanded[`${idx}:${normalize(exKey)}`];
                                   const sr = goalSetsRepsForExercise(ex, goalType);
                                   return (
                                     <li key={exIdx} style={{ color: '#dcdfdfe9', listStyle: 'none', marginBottom: '0.75rem' }}>
                                       <div
                                         role="button"
                                         onClick={() => toggleExpanded(idx, exKey)}
                                         style={{ cursor: 'pointer', fontWeight: 600, fontSize: '1.1rem' }}
                                       >
                                         {ex.workoutName}
                                         {sr && (
                                           <span style={{ marginLeft: '8px', color: '#e74c3c', fontWeight: 600 }}>
                                             ({sr})
                                           </span>
                                         )}
                                       </div>
                                      {isOpen && (
                                        <div style={{ marginTop: '0.35rem' }}>
                                          {sr && (
                                            <div style={{ color: '#e74c3c', fontWeight: 600 }}>Sets/Reps: {sr}</div>
                                          )}
                                          {ex.targetMuscle && (
                                            <div style={{ marginTop: '0.25rem', color: '#dcdfdfe9' }}>Target: {ex.targetMuscle}</div>
                                          )}
                                          {ex.steps && (
                                            <div style={{ marginTop: '0.25rem', color: '#dcdfdfe9' }}>Steps: {ex.steps}</div>
                                          )}
                                          <div style={{ marginTop: '0.5rem', height: '180px', background: 'transparent', border: '1px dashed #c5191919', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            {ex.gifLink ? (
                                              <img src={ex.gifLink} alt={ex.workoutName} style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: '6px' }} />
                                            ) : (
                                              <span style={{ color: '#dcdfdfe9' }}>GIF/Video</span>
                                            )}
                                          </div>
                                        </div>
                                      )}
                                      </li>
                                  );
                                })}
                              </ul>
                            )}
                          </div>
                        );
                        })
                      ) : (
                          <p>No split days available.</p>
                        )
                  )}
                </div>
              </div>
            </div>
          </div>


        </>
      )}
      {!loading && !error && !mySplit && (
        <p>No split found. Please complete onboarding to set your goal and training days.</p>
      )}
      </div> {/* Close goal-selection-content-container */}

      {/* AI Chatbot integration */}
      <AIAgent onAssist={handleChatbotAssist} />
    </div>
  );
};

export default GoalSelection;

// Helpers: focus-area extraction, filtering, and ordering by day focus
function getFocusAreasList(day) {
  const areas = [
    ...(Array.isArray(day?.focus) ? day.focus : []),
    ...(Array.isArray(day?.muscleAreas) ? day.muscleAreas : [])
  ].filter(Boolean);
  // Normalize and de-duplicate while preserving original case for display
  const seen = new Set();
  const ordered = [];
  areas.forEach(a => {
    const key = normalize(a);
    if (!seen.has(key)) { seen.add(key); ordered.push(a); }
  });
  return ordered;
}

function getMultiFocusLabel(day) {
  const areas = getFocusAreasList(day);
  return areas && areas.length ? areas.join(', ') : 'Focus';
}

// Chest sub-muscle detectors
function isUpperChest(ex) {
  const t = normalize(ex?.targetMuscle || '');
  const n = normalize(ex?.workoutName || '');
  return t.includes('upper chest') || t.includes('upper pec') || t.includes('upper pector')
    || n.includes('incline') || n.includes('upper chest');
}
function isMiddleChest(ex) {
  const t = normalize(ex?.targetMuscle || '');
  const n = normalize(ex?.workoutName || '');
  const isChest = t.includes('chest') || t.includes('pector') || n.includes('chest') || n.includes('pec');
  const incline = n.includes('incline') || t.includes('incline');
  const decline = n.includes('decline') || t.includes('decline');
  const midKeywords = t.includes('middle chest') || t.includes('mid chest');
  const flat = n.includes('flat') || n.includes('bench press') || n.includes('chest press') || n.includes('pec deck') || n.includes('chest fly') || n.includes('push up');
  return midKeywords || (isChest && !incline && !decline && (flat || (!t.includes('upper') && !t.includes('lower'))));
}
function isLowerChest(ex) {
  const t = normalize(ex?.targetMuscle || '');
  const n = normalize(ex?.workoutName || '');
  return t.includes('lower chest') || t.includes('lower pec') || t.includes('lower pector')
    || n.includes('decline') || n.includes('lower chest') || n.includes('dip');
}

function isFrontDelts(ex) {
  const t = normalize(ex?.targetMuscle || '');
  const n = normalize(ex?.workoutName || '');
  return t.includes('front delt') || t.includes('anterior') || t.includes('anterior deltoid') || n.includes('front raise') || n.includes('front delt') || n.includes('anterior deltoid');
}
function isSideDelts(ex) {
  const t = normalize(ex?.targetMuscle || '');
  const n = normalize(ex?.workoutName || '');
  return t.includes('side delt') || t.includes('lateral') || t.includes('lateral deltoid') || t.includes('middle delt') || n.includes('side delt') || n.includes('lateral delt') || n.includes('lateral raise');
}
function isRearDelts(ex) {
  const t = normalize(ex?.targetMuscle || '');
  const n = normalize(ex?.workoutName || '');
  return t.includes('rear delt') || t.includes('posterior') || t.includes('posterior deltoid') || n.includes('rear delt') || n.includes('reverse fly') || n.includes('face pull');
}

function isTriLongHead(ex) {
  const t = normalize(ex?.targetMuscle || '');
  const n = normalize(ex?.workoutName || '');
  return t.includes('long head') || n.includes('long head');
}
function isTriLateralHead(ex) {
  const t = normalize(ex?.targetMuscle || '');
  const n = normalize(ex?.workoutName || '');
  return t.includes('lateral head') || n.includes('lateral head');
}
function isTriMedialHead(ex) {
  const t = normalize(ex?.targetMuscle || '');
  const n = normalize(ex?.workoutName || '');
  return t.includes('medial head') || t.includes('short head') || n.includes('medial head') || n.includes('short head');
}
function isAbs(ex) {
  const t = normalize(ex?.targetMuscle || '');
  const n = normalize(ex?.workoutName || '');
  return t.includes('abdom') || t.includes('abs') || t.includes('core') || t.includes('oblique')
    || n.includes('crunch') || n.includes('leg raise') || n.includes('russian twist');
}
function isLowerAbs(ex) {
  const t = normalize(ex?.targetMuscle || '');
  const n = normalize(ex?.workoutName || '');
  return (t.includes('lower abdom') || n.includes('leg raise'));
}
function isUpperAbs(ex) {
  const t = normalize(ex?.targetMuscle || '');
  const n = normalize(ex?.workoutName || '');
  // Generic abdominals or crunches imply upper focus
  return (t.includes('abdom') && !t.includes('lower')) || n.includes('crunch');
}
function isObliques(ex) {
  const t = normalize(ex?.targetMuscle || '');
  const n = normalize(ex?.workoutName || '');
  return t.includes('oblique') || n.includes('russian twist');
}

// Back sub-muscle detectors
function isLats(ex) {
  const t = normalize(ex?.targetMuscle || '');
  const n = normalize(ex?.workoutName || '');
  return t.includes('lat') || t.includes('lats') || n.includes('lat') || n.includes('pulldown');
}
function isMidBack(ex) {
  const t = normalize(ex?.targetMuscle || '');
  const n = normalize(ex?.workoutName || '');
  return t.includes('mid back') || t.includes('middle back') || t.includes('rhomboid') || n.includes('row') || n.includes('t-bar');
}
function isLowerBack(ex) {
  const t = normalize(ex?.targetMuscle || '');
  const n = normalize(ex?.workoutName || '');
  return t.includes('lower back') || t.includes('erector') || t.includes('spinae') || n.includes('hyperextension') || n.includes('back extension');
}
function isTraps(ex) {
  const t = normalize(ex?.targetMuscle || '');
  const n = normalize(ex?.workoutName || '');
  return t.includes('trap') || n.includes('shrug') || n.includes('upright row');
}

// Biceps
function isBiceps(ex) {
  const t = normalize(ex?.targetMuscle || '');
  const n = normalize(ex?.workoutName || '');
  return t.includes('bicep') || t.includes('biceps') || n.includes('curl');
}

// Legs sub-muscles
function isQuads(ex) {
  const t = normalize(ex?.targetMuscle || '');
  const n = normalize(ex?.workoutName || '');
  return t.includes('quad') || t.includes('quadriceps') || n.includes('leg extension') || n.includes('front squat') || n.includes('hack squat');
}
function isHamstrings(ex) {
  const t = normalize(ex?.targetMuscle || '');
  const n = normalize(ex?.workoutName || '');
  return t.includes('hamstring') || n.includes('leg curl') || n.includes('romanian deadlift');
}
function isGlutes(ex) {
  const t = normalize(ex?.targetMuscle || '');
  const n = normalize(ex?.workoutName || '');
  return t.includes('glute') || t.includes('glutes') || t.includes('gluteus') || n.includes('hip thrust') || n.includes('glute bridge');
}
function isCalves(ex) {
  const t = normalize(ex?.targetMuscle || '');
  const n = normalize(ex?.workoutName || '');
  return t.includes('calf') || t.includes('calves') || t.includes('gastrocnemius') || t.includes('soleus') || n.includes('calf raise');
}

function orderByFocusAreas(exs, areas) {
  const list = Array.isArray(exs) ? exs : [];
  const focus = Array.isArray(areas) ? areas : [];
  if (focus.length === 0) return list;

  const ordered = [];
  focus.forEach(area => {
    const pool = list.filter(ex => belongsToArea(ex, area));
    const a = normalize(area);
    if (a.includes('chest')) {
      const upper = pool.filter(isUpperChest);
      const middle = pool.filter(isMiddleChest);
      const lower = pool.filter(isLowerChest);
      const set = new Set([...upper, ...middle, ...lower]);
      const rest = pool.filter(ex => !set.has(ex));
      ordered.push(...upper, ...middle, ...lower, ...rest);
    } else if (a.includes('shoulder') || a.includes('delt') || a.includes('deltoid')) {
      const front = pool.filter(isFrontDelts);
      const side = pool.filter(isSideDelts);
      const rear = pool.filter(isRearDelts);
      const set = new Set([...front, ...side, ...rear]);
      const rest = pool.filter(ex => !set.has(ex));
      ordered.push(...front, ...side, ...rear, ...rest);
    } else if (a.includes('tricep')) {
      const longH = pool.filter(isTriLongHead);
      const latH = pool.filter(isTriLateralHead);
      const medH = pool.filter(isTriMedialHead);
      const set = new Set([...longH, ...latH, ...medH]);
      const rest = pool.filter(ex => !set.has(ex));
      ordered.push(...longH, ...latH, ...medH, ...rest);
    } else if (a.includes('ab') || a.includes('core') || a.includes('oblique')) {
      const upperA = pool.filter(isUpperAbs);
      const lowerA = pool.filter(isLowerAbs);
      const obli = pool.filter(isObliques);
      const set = new Set([...upperA, ...lowerA, ...obli]);
      const rest = pool.filter(ex => !set.has(ex));
      ordered.push(...upperA, ...lowerA, ...obli, ...rest);
    } else if (a.includes('back')) {
      const lats = pool.filter(isLats);
      const midB = pool.filter(isMidBack);
      const lowB = pool.filter(isLowerBack);
      const traps = pool.filter(isTraps);
      const set = new Set([...lats, ...midB, ...lowB, ...traps]);
      const rest = pool.filter(ex => !set.has(ex));
      ordered.push(...lats, ...midB, ...lowB, ...traps, ...rest);
    } else if (a.includes('leg')) {
      const quads = pool.filter(isQuads);
      const hams = pool.filter(isHamstrings);
      const gls = pool.filter(isGlutes);
      const calves = pool.filter(isCalves);
      const set = new Set([...quads, ...hams, ...gls, ...calves]);
      const rest = pool.filter(ex => !set.has(ex));
      ordered.push(...quads, ...hams, ...gls, ...calves, ...rest);
    } else {
      ordered.push(...pool);
    }
  });
  return ordered;
}

// Select 6–8 exercises with submuscle coverage and focus-only filtering
function select6to8WithCoverage(exs, areas) {
  const list = Array.isArray(exs) ? exs : [];
  const focus = Array.isArray(areas) ? areas : [];
  const targetTotal = 6 + Math.floor(Math.random() * 3); // 6–8

  const selected = [];
  const seen = new Set();
  const pushUnique = (ex) => {
    if (!ex || !ex.workoutName) return;
    const key = (ex.workoutName || '').trim().toLowerCase();
    if (seen.has(key)) return;
    selected.push(ex);
    seen.add(key);
  };

  // Coverage per focus area
  focus.forEach(area => {
    const pool = list.filter(ex => belongsToArea(ex, area));
    if (normalize(area).includes('chest')) {
      const upper = pool.filter(isUpperChest);
      const middle = pool.filter(isMiddleChest);
      const lower = pool.filter(isLowerChest);
      [upper, middle, lower].forEach(group => {
        if (group.length > 0) pushUnique(sampleArray(group, 1, ex => (ex.workoutName || '').toLowerCase())[0]);
      });
    } else if (normalize(area).includes('ab') || normalize(area).includes('core') || normalize(area).includes('oblique')) {
      const upperA = pool.filter(isUpperAbs);
      const lowerA = pool.filter(isLowerAbs);
      const obli = pool.filter(isObliques);
      [upperA, lowerA, obli].forEach(group => {
        if (group.length > 0) pushUnique(sampleArray(group, 1, ex => (ex.workoutName || '').toLowerCase())[0]);
      });
    } else {
      if (pool.length > 0) pushUnique(sampleArray(pool, 1, ex => (ex.workoutName || '').toLowerCase())[0]);
    }
  });

  // Fill remaining from focus-restricted pool
  const fillCount = Math.max(0, targetTotal - selected.length);
  if (fillCount > 0) {
    const focusPool = list.filter(ex => focus.some(a => belongsToArea(ex, a)) && !seen.has((ex.workoutName || '').toLowerCase()));
    const fill = sampleArray(focusPool, fillCount, ex => (ex.workoutName || '').toLowerCase());
    fill.forEach(pushUnique);
  }

  return selected;
}

function getExerciseName(ex) {
  return (ex?.workoutName || ex?.exerciseName || ex?.name || '').trim();
}

function getDayExercises(day) {
  if (Array.isArray(day?.exercises)) return day.exercises;
  const workouts = Array.isArray(day?.workouts) ? day.workouts : [];
  return workouts.flatMap(w => Array.isArray(w.exercises) ? w.exercises : []);
}

const DEFAULT_AREA_WEIGHTS = { chest: 3, triceps: 2, abs: { min: 1, max: 2 } };

function select6to8WithWeights(exs, areas, weights = DEFAULT_AREA_WEIGHTS) {
  const list = Array.isArray(exs) ? exs : [];
  const focus = Array.isArray(areas) ? areas : [];
  const targetTotal = 6 + Math.floor(Math.random() * 3); // 6–8

  const selected = [];
  const seen = new Set();
  const pushUnique = (ex) => {
    if (!ex) return;
    const key = normalize(getExerciseName(ex));
    if (!key || seen.has(key)) return;
    selected.push(ex);
    seen.add(key);
  };

  // If no focus is provided, just sample 6–8 from the list
  if (focus.length === 0) {
    const s = sampleArray(list, targetTotal, ex => normalize(getExerciseName(ex)));
    s.forEach(pushUnique);
    return selected;
  }

  const poolFor = (key) => list.filter(ex => {
    if (key === 'chest') return belongsToArea(ex, 'Chest');
    if (key === 'triceps') return belongsToArea(ex, 'Triceps');
    if (key === 'abs') return belongsToArea(ex, 'Abs') || belongsToArea(ex, 'Core') || belongsToArea(ex, 'Obliques');
    return belongsToArea(ex, key);
  });

  // Minimums per area with coverage for chest/abs; for unknown areas, ensure at least 1 pick
  focus.forEach((area, idx) => {
    const key = normalizeAreaKey(area);
    const w = weights[key];
    const defaultMin = idx === 0 ? 2 : 1; // sensible fallback when no explicit weight exists
    const desiredMin = typeof w === 'number' ? w : (w && typeof w === 'object' ? (w.min || defaultMin) : defaultMin);
    if (desiredMin <= 0) return;
    const pool = poolFor(key);

    if (key === 'chest') {
      const upper = pool.filter(isUpperChest);
      const middle = pool.filter(isMiddleChest);
      const lower = pool.filter(isLowerChest);
      const groups = [upper, middle, lower];
      let picks = 0;
      for (const g of groups) {
        if (picks >= desiredMin) break;
        if (g.length > 0) {
          const s = sampleArray(g.filter(ex => !seen.has(normalize(getExerciseName(ex)))), 1, ex => normalize(getExerciseName(ex)));
          s.forEach(pushUnique);
          picks += s.length;
        }
      }
      const remaining = pool.filter(ex => !seen.has(normalize(getExerciseName(ex))));
      const fill = sampleArray(remaining, Math.max(0, desiredMin - picks), ex => normalize(getExerciseName(ex)));
      fill.forEach(pushUnique);
    } else if (key === 'abs') {
      const upperA = pool.filter(isUpperAbs);
      const lowerA = pool.filter(isLowerAbs);
      const obli = pool.filter(isObliques);
      const groups = [upperA, lowerA, obli];
      let picks = 0;
      for (const g of groups) {
        if (picks >= desiredMin) break;
        if (g.length > 0) {
          const s = sampleArray(g.filter(ex => !seen.has(normalize(getExerciseName(ex)))), 1, ex => normalize(getExerciseName(ex)));
          s.forEach(pushUnique);
          picks += s.length;
        }
      }
      const remaining = pool.filter(ex => !seen.has(normalize(getExerciseName(ex))));
      const fill = sampleArray(remaining, Math.max(0, desiredMin - picks), ex => normalize(getExerciseName(ex)));
      fill.forEach(pushUnique);
    } else {
      const remaining = pool.filter(ex => !seen.has(normalize(getExerciseName(ex))));
      const s = sampleArray(remaining, desiredMin, ex => normalize(getExerciseName(ex)));
      s.forEach(pushUnique);
    }
  });

  // Fill up to targetTotal using optional extras (max) and then any focus pool
  const weightedKeys = focus.map(normalizeAreaKey);
  const nextCandidate = () => {
    for (const k of weightedKeys) {
      const w = weights[k];
      const maxExtra = typeof w === 'object' && typeof w.max === 'number' ? Math.max(0, w.max - (w.min || 0)) : 0;
      if (maxExtra <= 0) continue;
      const pool = poolFor(k).filter(ex => !seen.has(normalize(getExerciseName(ex))));
      if (pool.length > 0) {
        const s = sampleArray(pool, 1, ex => normalize(getExerciseName(ex)));
        if (s.length > 0) return s[0];
      }
    }
    const anyFocus = list.filter(ex => weightedKeys.some(k => belongsToArea(ex, k)) && !seen.has(normalize(getExerciseName(ex))));
    const s = sampleArray(anyFocus, 1, ex => normalize(getExerciseName(ex)));
    return s[0];
  };

  while (selected.length < targetTotal) {
    const next = nextCandidate();
    if (!next) break;
    pushUnique(next);
  }

  return selected;
}

function normalizeAreaKey(area) {
  const a = normalize(area || '');
  if (a.includes('chest')) return 'chest';
  if (a.includes('tricep')) return 'triceps';
  if (a.includes('shoulder') || a.includes('delt') || a.includes('deltoid')) return 'shoulders';
  if (a.includes('ab') || a.includes('core') || a.includes('oblique')) return 'abs';
  return a;
}

function belongsToArea(ex, area) {
  const t = normalize(ex?.targetMuscle || '');
  const n = normalize(ex?.workoutName || '');
  const a = normalize(area || '');
  if (a.includes('chest')) return t.includes('chest') || n.includes('chest');
  if (a.includes('tricep')) return t.includes('tricep') || n.includes('tricep');
  if (a.includes('shoulder') || a.includes('delt') || a.includes('deltoid')) {
    return t.includes('shoulder') || t.includes('delt') || t.includes('deltoid') || n.includes('shoulder') || n.includes('delt') || n.includes('deltoid');
  }
  if (a.includes('ab') || a.includes('core') || a.includes('oblique')) {
    return t.includes('abdom') || t.includes('abs') || t.includes('core') || t.includes('oblique')
      || n.includes('crunch') || n.includes('leg raise') || n.includes('russian twist');
  }
  // Back synonyms and common movements
  if (a.includes('back')) {
    return t.includes('back') || t.includes('lat') || t.includes('lats') || t.includes('trap') || t.includes('rhomboid') || t.includes('erector') || t.includes('spinae') || t.includes('lower back')
      || n.includes('row') || n.includes('pulldown') || n.includes('deadlift') || n.includes('hyperextension');
  }
  // Biceps synonyms and movements
  if (a.includes('bicep')) {
    return t.includes('bicep') || t.includes('biceps') || n.includes('curl') || n.includes('bicep');
  }
  // Legs synonyms and movements
  if (a.includes('leg')) {
    return t.includes('leg') || t.includes('quad') || t.includes('quadriceps') || t.includes('hamstring') || t.includes('glute') || t.includes('glutes') || t.includes('calf')
      || n.includes('squat') || n.includes('lunge') || n.includes('leg press') || n.includes('leg curl') || n.includes('leg extension') || n.includes('calf raise') || n.includes('hip thrust');
  }
  // Fallback: direct text match on target and name
  return t.includes(a) || n.includes(a);
}

function filterByFocusAreas(exs, areas) {
  const list = Array.isArray(exs) ? exs : [];
  const focus = Array.isArray(areas) ? areas : [];
  if (focus.length === 0) return list;
  return list.filter(ex => focus.some(area => belongsToArea(ex, area)));
}

function selectBySubmusclePerFocus(exs, areas) {
  const list = Array.isArray(exs) ? exs : [];
  const focus = Array.isArray(areas) ? areas : [];
  const selected = [];
  const seen = new Set();
  const pushUnique = (ex) => {
    if (!ex) return;
    const key = normalize(getExerciseName(ex));
    if (!key || seen.has(key)) return;
    selected.push(ex);
    seen.add(key);
  };
  const perSubCount = focus.length >= 3 ? 1 : (2 + Math.floor(Math.random() * 2)); // 2–3 when <3 areas

  const poolFor = (key) => list.filter(ex => {
    if (key === 'chest') return belongsToArea(ex, 'Chest');
    if (key === 'triceps') return belongsToArea(ex, 'Triceps');
    if (key === 'shoulders') return belongsToArea(ex, 'Shoulders') || belongsToArea(ex, 'Delts') || belongsToArea(ex, 'Deltoid');
    if (key === 'abs') return belongsToArea(ex, 'Abs') || belongsToArea(ex, 'Core') || belongsToArea(ex, 'Obliques');
    return belongsToArea(ex, key);
  });

  const groupsFor = (key, pool) => {
    if (key === 'chest') {
      return [pool.filter(isUpperChest), pool.filter(isMiddleChest), pool.filter(isLowerChest)];
    }
    if (key === 'shoulders') {
      return [pool.filter(isFrontDelts), pool.filter(isSideDelts), pool.filter(isRearDelts)];
    }
    if (key === 'triceps') {
      return [pool.filter(isTriLongHead), pool.filter(isTriLateralHead), pool.filter(isTriMedialHead)];
    }
    if (key === 'abs') {
      return [pool.filter(isUpperAbs), pool.filter(isLowerAbs), pool.filter(isObliques)];
    }
    if (key === 'back') {
      return [pool.filter(isLats), pool.filter(isMidBack), pool.filter(isLowerBack), pool.filter(isTraps)];
    }
    if (key === 'legs') {
      return [pool.filter(isQuads), pool.filter(isHamstrings), pool.filter(isGlutes), pool.filter(isCalves)];
    }
    return [pool];
  };

  focus.forEach(area => {
    const key = normalizeAreaKey(area);
    const pool = poolFor(key);
    const groups = groupsFor(key, pool);
    groups.forEach(group => {
      const candidates = group.filter(ex => !seen.has(normalize(getExerciseName(ex))));
      const picks = sampleArray(candidates, perSubCount, ex => normalize(getExerciseName(ex)));
      picks.forEach(pushUnique);
    });
    // If no sub-muscle matched, pick at least one from the area pool
    if (!groups.some(g => g.length > 0) && pool.length > 0) {
      const s = sampleArray(pool.filter(ex => !seen.has(normalize(getExerciseName(ex)))), 1, ex => normalize(getExerciseName(ex)));
      s.forEach(pushUnique);
    }
  });

  const targetTotal = 6 + Math.floor(Math.random() * 3);
  if (selected.length === 0) {
    const fallback = sampleArray(list, targetTotal, ex => normalize(getExerciseName(ex)));
    fallback.forEach(pushUnique);
  }

  if (selected.length > targetTotal) {
    const trimmed = sampleArray(selected, targetTotal, ex => normalize(getExerciseName(ex)));
    return trimmed;
  }

  return selected;
}