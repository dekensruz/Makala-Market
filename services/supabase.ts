
import { createClient } from '@supabase/supabase-js';
import { Database } from '../database.types';

const supabaseUrl = 'https://jsxcaghcjsnszxpibsof.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpzeGNhZ2hjanNuc3p4cGlic29mIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTI4Mzc3MjksImV4cCI6MjA2ODQxMzcyOX0.N3ck5r40AdVrcslQ5DEUf5I9GeAOqV3d1Y7TYkGrETQ';

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);
