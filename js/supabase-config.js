/* =============================================
   SUPABASE CONFIG — Configuração do banco em nuvem
   ============================================= */
window.App = window.App || {};

const supabaseUrl = 'https://nchxzxmodieskdwobgqm.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5jaHh6eG1vZGllc2tkd29iZ3FtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODExMjA1OTEsImV4cCI6MjA5NjY5NjU5MX0.txPq-3IjJoEEc9_lHAjBQIOdgPux31yb-3GEkdOtNxg';

// Initialize Supabase client
window.supabaseClient = supabase.createClient(supabaseUrl, supabaseKey);
