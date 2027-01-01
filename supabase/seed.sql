-- Educate Me Foundation — Programs Inventory Management System
-- Seed Script: 3 Regional Warehouses & Institutional SOPs
-- Note: Zero Credential Exposure Policy — plaintext passwords are NEVER stored in seed scripts.
-- Create auth.users entries via Supabase Auth Dashboard / Admin API for:
--   Manager:           Ahmed_Manger@EducateMe.com (warehouse_id = NULL)
--   Officer (ASW):     Aya_Aswan@EducateMe.com
--   Officer (CAI-MD):  Mohamed_ma3ady@EducateMe.com
--   Officer (DMT):     Heba_Demyat@EducateMe.com

INSERT INTO public.warehouses (id, name, code, city, address, is_active)
VALUES
  ('11111111-1111-1111-1111-111111111101', 'Aswan Warehouse', 'ASW', 'Aswan', 'Aswan Programs Hub, Aswan Governorate, Egypt', true),
  ('11111111-1111-1111-1111-111111111102', 'Cairo – Maadi Warehouse', 'CAI-MD', 'Cairo', 'Building 4, Street 275, Maadi 11742, Cairo, Egypt', true),
  ('11111111-1111-1111-1111-111111111103', 'Damietta Warehouse', 'DMT', 'Damietta', 'Damietta Regional Operations Center, Damietta, Egypt', true)
ON CONFLICT (code) DO NOTHING;
