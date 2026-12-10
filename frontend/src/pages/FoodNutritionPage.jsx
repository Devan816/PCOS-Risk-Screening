import React, { useEffect, useState } from 'react';
import {
  Utensils,
  Droplets,
  Plus,
  Minus,
  CheckCircle2,
  Info,
  Loader2,
  Calendar,
  Sparkles
} from 'lucide-react';
import {
  getNutritionData,
  updateNutritionPreferences,
  updateWaterIntake,
  extractApiError
} from '../services/api';
import { useToast } from '../components/Toast';

const ALLERGY_OPTIONS = ['Dairy', 'Nuts', 'Gluten', 'Eggs', 'Seafood', 'Soy'];
const MEAL_TABS = ['All', 'Breakfast', 'Lunch', 'Snacks', 'Dinner'];

const WEEKLY_INDIAN_PLAN = [
  { day: 'Monday', breakfast: 'Ragi malt with soaked almonds', lunch: 'Palak masoor dal, jowar roti & cucumber', dinner: 'Lauki chana dal khichdi' },
  { day: 'Tuesday', breakfast: 'Moong dal & spinach chilla + curd', lunch: 'Rajma, brown rice & sautéed bhindi', dinner: 'Mixed vegetable & oats soup + roti' },
  { day: 'Wednesday', breakfast: 'Vegetable poha with peanuts & guava', lunch: 'Methi dal, whole-wheat phulka & salad', dinner: 'Grilled paneer/tofu stir-fry with greens' },
  { day: 'Thursday', breakfast: 'Ragi dosa with sambar', lunch: 'Curd rice with flaxseed & drumstick poriyal', dinner: 'Warm moong dal soup & multigrain roti' },
  { day: 'Friday', breakfast: 'Overnight oats with pomegranate & walnuts', lunch: 'Chana masala, bajra roti & kachumber', dinner: 'Spinach & lentil soup + steamed veggies' },
  { day: 'Saturday', breakfast: 'Besan chilla with coriander chutney', lunch: 'Toor dal tadka, brown rice & palak', dinner: 'Light khichdi with roasted jeera buttermilk' },
  { day: 'Sunday', breakfast: 'Ragi idli with coconut-mint chutney', lunch: 'Balanced home thali with dal, greens & curd', dinner: 'Clear vegetable & herb soup' },
];

export default function FoodNutritionPage() {
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [prefs, setPrefs] = useState({
    dietary_preference: 'Vegetarian',
    allergies: [],
    health_goals: 'Hormonal & Iron Balance',
    water_goal_glasses: 8,
  });
  const [waterCount, setWaterCount] = useState(0);
  const [meals, setMeals] = useState([]);
  const [activeMealTab, setActiveMealTab] = useState('All');
  const [viewMode, setViewMode] = useState('meals'); // 'meals' | 'weekly'

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await getNutritionData();
      if (res?.preferences) setPrefs(res.preferences);
      setWaterCount(res?.water_today?.glasses_count || 0);
      setMeals(res?.meals || []);
    } catch (err) {
      addToast(extractApiError(err, 'Failed to load nutrition recommendations.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleAllergy = (allergy) => {
    setPrefs((prev) => {
      const has = prev.allergies.includes(allergy);
      return {
        ...prev,
        allergies: has ? prev.allergies.filter((a) => a !== allergy) : [...prev.allergies, allergy],
      };
    });
  };

  const handleSavePreferences = async (e) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      const res = await updateNutritionPreferences(prefs);
      if (res?.preferences) setPrefs(res.preferences);
      setMeals(res?.meals || []);
      addToast('Dietary preferences and meal plan updated!', 'success');
    } catch (err) {
      addToast(extractApiError(err, 'Could not update preferences.'), 'error');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleWaterChange = async (nextCount) => {
    const clamped = Math.max(0, Math.min(20, nextCount));
    setWaterCount(clamped);
    try {
      await updateWaterIntake({ glasses_count: clamped });
    } catch (err) {
      addToast(extractApiError(err, 'Could not save water intake.'), 'error');
    }
  };

  const displayedMeals =
    activeMealTab === 'All' ? meals : meals.filter((m) => m.meal_type === activeMealTab);

  const waterProgress = Math.min(100, Math.round((waterCount / Math.max(1, prefs.water_goal_glasses)) * 100));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="space-y-2 border-b border-purple-100 pb-5">
        <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-semibold">
          <Utensils className="w-3.5 h-3.5" />
          <span>Sakhi Balanced Indian Nutrition</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Food & Nutrition Recommendations
        </h1>
        <p className="text-xs text-slate-600 max-w-2xl">
          Practical, iron-rich, PCOS-conscious Indian meal ideas featuring ragi, dal, spinach, fruits, nuts, vegetables, whole grains, and curd—customized to your dietary preference and allergies.
        </p>
      </div>

      {/* Balanced Wellness Disclaimer */}
      <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200 text-xs text-purple-950 flex items-start space-x-2.5">
        <Info className="w-4 h-4 text-purple-700 flex-shrink-0 mt-0.5" />
        <span>
          <strong>Nutrition Guidance Note:</strong> Wholesome Indian meals support steady blood sugar, iron replenishment, and daily energy. No specific food cures PCOS or hormonal conditions; pair balanced nutrition with medical advice from your healthcare provider.
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Preferences + Water Reminder */}
        <div className="lg:col-span-4 space-y-6">
          {/* Daily Water Tracker */}
          <div className="rounded-3xl bg-gradient-to-br from-purple-600 to-pink-500 text-white p-6 shadow-soft-lg space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Droplets className="w-5 h-5 text-pink-100" />
                <h2 className="text-base font-bold">Daily Water Reminder</h2>
              </div>
              <span className="text-xs font-bold bg-white/20 px-2.5 py-1 rounded-full">
                Goal: {prefs.water_goal_glasses} glasses
              </span>
            </div>

            <div className="flex items-center justify-between bg-white/15 rounded-2xl p-4">
              <button
                type="button"
                onClick={() => handleWaterChange(waterCount - 1)}
                className="w-9 h-9 rounded-xl bg-white/20 hover:bg-white/30 flex items-center justify-center"
                aria-label="Decrease water glasses"
              >
                <Minus className="w-4 h-4" />
              </button>
              <div className="text-center">
                <span className="text-3xl font-extrabold">{waterCount}</span>
                <span className="text-xs block text-purple-100">glasses today</span>
              </div>
              <button
                type="button"
                onClick={() => handleWaterChange(waterCount + 1)}
                className="w-9 h-9 rounded-xl bg-white text-purple-700 hover:bg-purple-50 flex items-center justify-center"
                aria-label="Increase water glasses"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1">
              <div className="w-full h-2.5 rounded-full bg-white/25 overflow-hidden">
                <div className="h-full bg-white rounded-full transition-all" style={{ width: `${waterProgress}%` }} />
              </div>
              <p className="text-[11px] text-purple-100">
                {waterProgress >= 100
                  ? 'Daily hydration goal reached!'
                  : `${Math.max(0, prefs.water_goal_glasses - waterCount)} more glass(es) recommended today.`}
              </p>
            </div>
          </div>

          {/* Dietary Preferences & Allergy Settings */}
          <form
            onSubmit={handleSavePreferences}
            className="rounded-3xl bg-white border border-purple-100 p-6 shadow-soft space-y-4"
          >
            <h3 className="text-sm font-extrabold text-slate-900 border-b border-purple-50 pb-2.5">
              Diet & Allergy Preferences
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Dietary Preference
              </label>
              <select
                value={prefs.dietary_preference}
                onChange={(e) => setPrefs({ ...prefs, dietary_preference: e.target.value })}
                className="w-full rounded-xl border border-purple-100 bg-purple-50/30 px-3 py-2.5 text-xs font-semibold"
              >
                <option value="Vegetarian">Vegetarian</option>
                <option value="Eggetarian">Eggetarian</option>
                <option value="Non-Vegetarian">Non-Vegetarian</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Exclude Allergens
              </label>
              <div className="flex flex-wrap gap-1.5">
                {ALLERGY_OPTIONS.map((al) => {
                  const selected = prefs.allergies.includes(al);
                  return (
                    <button
                      key={al}
                      type="button"
                      onClick={() => toggleAllergy(al)}
                      className={`px-3 py-1 rounded-xl text-xs font-semibold border transition-all ${
                        selected
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-purple-300'
                      }`}
                    >
                      {al}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Daily Water Goal (Glasses)
              </label>
              <input
                type="number"
                min="4"
                max="16"
                value={prefs.water_goal_glasses}
                onChange={(e) => setPrefs({ ...prefs, water_goal_glasses: Number(e.target.value) })}
                className="w-full rounded-xl border border-purple-100 bg-purple-50/30 px-3 py-2 text-xs font-semibold"
              />
            </div>

            <button
              type="submit"
              disabled={savingPrefs}
              className="w-full py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-sm transition-all disabled:opacity-60 inline-flex items-center justify-center space-x-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{savingPrefs ? 'Saving...' : 'Save Preferences'}</span>
            </button>
          </form>
        </div>

        {/* Right: Personalized Meal Cards & Weekly Plan */}
        <div className="lg:col-span-8 space-y-5">
          {/* View Mode Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex bg-white p-1 rounded-2xl border border-purple-100 shadow-2xs">
              <button
                type="button"
                onClick={() => setViewMode('meals')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  viewMode === 'meals' ? 'bg-purple-600 text-white' : 'text-slate-600 hover:text-purple-700'
                }`}
              >
                Personalized Meals
              </button>
              <button
                type="button"
                onClick={() => setViewMode('weekly')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all inline-flex items-center space-x-1.5 ${
                  viewMode === 'weekly' ? 'bg-purple-600 text-white' : 'text-slate-600 hover:text-purple-700'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>7-Day Indian Plan</span>
              </button>
            </div>

            {viewMode === 'meals' && (
              <div className="flex flex-wrap gap-1.5">
                {MEAL_TABS.map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveMealTab(tab)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                      activeMealTab === tab
                        ? 'bg-pink-500 text-white border-pink-500'
                        : 'bg-white text-slate-600 border-purple-100 hover:border-purple-300'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            )}
          </div>

          {loading ? (
            <div className="py-16 flex justify-center">
              <Loader2 className="w-7 h-7 animate-spin text-purple-600" />
            </div>
          ) : viewMode === 'meals' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {displayedMeals.map((meal) => (
                <div
                  key={meal.id}
                  className="rounded-3xl bg-white border border-purple-100 p-5 shadow-soft space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800 uppercase">
                        {meal.meal_type}
                      </span>
                      <Sparkles className="w-4 h-4 text-pink-400" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{meal.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{meal.description}</p>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-purple-50">
                    <p className="text-[11px] font-semibold text-purple-800">{meal.nutrients}</p>
                    <div className="flex flex-wrap gap-1">
                      {meal.highlights.map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] px-2 py-0.5 rounded-full bg-pink-50 text-pink-700 border border-pink-100 font-semibold"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-3xl bg-white border border-purple-100 p-6 shadow-soft overflow-x-auto">
              <h3 className="text-base font-extrabold text-slate-900 mb-4">
                Balanced Indian Weekly Meal Plan ({prefs.dietary_preference})
              </h3>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-purple-100 text-slate-500 uppercase text-[11px]">
                    <th className="py-2.5 px-3">Day</th>
                    <th className="py-2.5 px-3">Breakfast</th>
                    <th className="py-2.5 px-3">Lunch</th>
                    <th className="py-2.5 px-3">Dinner</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-purple-50">
                  {WEEKLY_INDIAN_PLAN.map((row) => (
                    <tr key={row.day} className="hover:bg-purple-50/40">
                      <td className="py-3 px-3 font-bold text-purple-900">{row.day}</td>
                      <td className="py-3 px-3 text-slate-700">{row.breakfast}</td>
                      <td className="py-3 px-3 text-slate-700">{row.lunch}</td>
                      <td className="py-3 px-3 text-slate-700">{row.dinner}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
