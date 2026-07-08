import { supabase } from "@/lib/supabase";

export async function loadSchools(filters?: {
  region_id?: string;
  type?: string;
  ownership?: string;
  search?: string;
}) {
  let query = supabase
    .from("schools")
    .select(`
      *,
      regions ( id, name, code ),
      school_capacities (
        id, total_capacity, reserved_seats, filled_seats, academic_year_id,
        academic_years ( label, is_active )
      )
    `)
    .is("deleted_at", null)
    .order("name", { ascending: true });

  if (filters?.region_id) query = query.eq("region_id", filters.region_id);
  if (filters?.type)      query = query.eq("type", filters.type);
  if (filters?.ownership) query = query.eq("ownership", filters.ownership);
  if (filters?.search)    query = query.ilike("name", `%${filters.search}%`);

  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function loadSchool(id: string) {
  const { data, error } = await supabase
    .from("schools")
    .select(`
      *,
      regions ( id, name, code ),
      school_capacities (
        id, total_capacity, reserved_seats, filled_seats,
        academic_years ( id, label, is_active )
      )
    `)
    .eq("id", id)
    .single();
  if (error) throw error;
  return data;
}

export async function loadRegions() {
  const { data, error } = await supabase.from("regions").select("*").order("name");
  if (error) throw error;
  return data ?? [];
}
