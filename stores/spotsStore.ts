import { create } from 'zustand';
import { supabase } from '@/lib/supabase';
import { SpotCategory, SpotWithStats } from '@/types';

interface SpotsState {
  spots: SpotWithStats[];
  loading: boolean;
  selectedCategory: SpotCategory | null;
  setSelectedCategory: (category: SpotCategory | null) => void;
  fetchSpots: () => Promise<void>;
}

export const useSpotsStore = create<SpotsState>((set, get) => ({
  spots: [],
  loading: false,
  selectedCategory: null,

  setSelectedCategory: (category) => {
    set({ selectedCategory: category });
    get().fetchSpots();
  },

  fetchSpots: async () => {
    set({ loading: true });
    const { selectedCategory } = get();

    let query = supabase
      .from('spots_with_stats')
      .select('*')
      .order('created_at', { ascending: false });

    if (selectedCategory) {
      query = query.eq('category', selectedCategory);
    }

    const { data } = await query;
    set({ spots: (data as SpotWithStats[]) ?? [], loading: false });
  },
}));
