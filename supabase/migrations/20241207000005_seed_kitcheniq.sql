-- Vallinate | KitchenIQ Command Centre — seed data
-- Imported from product/research brief; NOT independently verified scientific findings.

-- Stable IDs for references from app fixtures
-- Organisation Vallinate
-- Project KitchenIQ

insert into public.organisations (id, name, slug, description)
values (
  'a0000000-0000-4000-8000-000000000001',
  'Vallinate',
  'vallinate',
  'Vallinate — smart kitchen sensing and KitchenIQ research programme.'
)
on conflict (id) do nothing;

insert into public.projects (id, organisation_id, name, slug, description)
values (
  'a0000000-0000-4000-8000-000000000002',
  'a0000000-0000-4000-8000-000000000001',
  'KitchenIQ',
  'kitcheniq',
  'KitchenIQ Command Centre — multimodal food preparation intelligence and sensing architecture.'
)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Knowledge records (brief import; each tagged via source metadata)
-- ---------------------------------------------------------------------------

insert into public.knowledge_records (id, project_id, title, summary, body, status, confidential, tags)
values
  (
    'b1000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000002',
    'Smart cutting-board architecture',
    '[Imported context] Primary edge device: instrumented cutting board aggregating weigh, motion, and optional chemical/visual sensing.',
    'Imported from Vallinate/KitchenIQ brief. Not independently verified. The cutting board is the central kitchen surface for load, motion, and optional adjunct sensors.',
    'confirmed_direction',
    false,
    array['hardware', 'edge', 'cutting-board']
  ),
  (
    'b1000000-0000-4000-8000-000000000002',
    'a0000000-0000-4000-8000-000000000002',
    'Single load cell (6–10 kg range)',
    '[Imported context] One primary load cell rated for 6–10 kg on the board; not distributed across cookware.',
    'Brief direction: single high-capacity load cell for board-level weighing during prep.',
    'confirmed_direction',
    false,
    array['load-cell', 'weighing']
  ),
  (
    'b1000000-0000-4000-8000-000000000003',
    'a0000000-0000-4000-8000-000000000002',
    'HX711 ADC for load cell',
    '[Imported context] HX711 amplifier/ADC pairing for the primary load cell.',
    'Imported hardware stack note from brief.',
    'confirmed_direction',
    false,
    array['hx711', 'adc']
  ),
  (
    'b1000000-0000-4000-8000-000000000004',
    'a0000000-0000-4000-8000-000000000002',
    'MEMS accelerometer on board',
    '[Imported context] MEMS accelerometer captures board motion, taps, and stability during cutting.',
    'Motion sensing supports activity classification and quality-of-prep heuristics.',
    'confirmed_direction',
    false,
    array['mems', 'motion']
  ),
  (
    'b1000000-0000-4000-8000-000000000005',
    'a0000000-0000-4000-8000-000000000002',
    'No load cells in pots or pans',
    '[Imported context] Explicit non-goal: avoid load cells embedded in pots/pans; board-centric weighing only.',
    'Historical product constraint from brief.',
    'historical_decision',
    false,
    array['weighing', 'scope']
  ),
  (
    'b1000000-0000-4000-8000-000000000006',
    'a0000000-0000-4000-8000-000000000002',
    'Electrochemical sensing pathway',
    '[Imported context] Electrochemical sensing explored for analyte cues (e.g. glucose, pH, sodium).',
    'Lab-scale direction; requires validation for kitchen environments.',
    'under_validation',
    false,
    array['electrochemistry', 'sensing']
  ),
  (
    'b1000000-0000-4000-8000-000000000007',
    'a0000000-0000-4000-8000-000000000002',
    'Potentiostat MVP',
    '[Imported context] Minimal potentiostat electronics MVP for electrochemical experiments.',
    'Engineering prototype stage per brief.',
    'under_validation',
    false,
    array['potentiostat', 'hardware']
  ),
  (
    'b1000000-0000-4000-8000-000000000008',
    'a0000000-0000-4000-8000-000000000002',
    'Glucose, pH, and sodium analyte candidates',
    '[Imported context] Candidate analytes for electrochemical channels: glucose, pH, sodium.',
    'Candidate list from brief — not validated for in-kitchen use.',
    'proposed',
    false,
    array['analytes', 'electrochemistry']
  ),
  (
    'b1000000-0000-4000-8000-000000000009',
    'a0000000-0000-4000-8000-000000000002',
    'Camera-based food recognition',
    '[Imported context] Overhead or bench camera for visual food and preparation recognition.',
    'Part of multimodal stack.',
    'confirmed_direction',
    false,
    array['vision', 'camera']
  ),
  (
    'b1000000-0000-4000-8000-000000000010',
    'a0000000-0000-4000-8000-000000000002',
    'Weight measurement on board',
    '[Imported context] Weight measurement as core modality tied to cutting-board load cell.',
    'Complements vision and optional chemical sensing.',
    'confirmed_direction',
    false,
    array['weighing']
  ),
  (
    'b1000000-0000-4000-8000-000000000011',
    'a0000000-0000-4000-8000-000000000002',
    'Electronic nose (e-nose)',
    '[Imported context] E-nose modality under consideration for aroma/volatile cues.',
    'Exploratory; kitchen interference TBD.',
    'proposed',
    false,
    array['e-nose', 'volatile']
  ),
  (
    'b1000000-0000-4000-8000-000000000012',
    'a0000000-0000-4000-8000-000000000002',
    'Near-infrared (NIR) sensing',
    '[Imported context] NIR sensing candidate for composition hints.',
    'Exploratory modality from brief.',
    'proposed',
    false,
    array['nir', 'spectroscopy']
  ),
  (
    'b1000000-0000-4000-8000-000000000013',
    'a0000000-0000-4000-8000-000000000002',
    'Uncertainty-triggered sensor selection',
    '[Imported context] When model uncertainty is high, selectively invoke additional sensors/modalities.',
    'Active inference style routing from brief.',
    'proposed',
    false,
    array['fusion', 'uncertainty']
  ),
  (
    'b1000000-0000-4000-8000-000000000014',
    'a0000000-0000-4000-8000-000000000002',
    'Multimodal fusion',
    '[Imported context] Fuse weight, motion, vision, and optional chemical/volatile/NIR evidence.',
    'Core KitchenIQ integration pattern.',
    'confirmed_direction',
    false,
    array['fusion', 'multimodal']
  ),
  (
    'b1000000-0000-4000-8000-000000000015',
    'a0000000-0000-4000-8000-000000000002',
    'DINOv2 visual backbone',
    '[Imported context] DINOv2 as candidate self-supervised visual foundation model.',
    'Model choice subject to kitchen-domain adaptation.',
    'proposed',
    false,
    array['dinov2', 'ml']
  ),
  (
    'b1000000-0000-4000-8000-000000000016',
    'a0000000-0000-4000-8000-000000000002',
    'KitchenIQ visual adapter',
    '[Imported context] Domain adapter / fine-tune head on top of visual foundation for kitchen scenes.',
    'Planned ML component.',
    'under_validation',
    false,
    array['adapter', 'vision']
  ),
  (
    'b1000000-0000-4000-8000-000000000017',
    'a0000000-0000-4000-8000-000000000002',
    'Identity, family, and state representations',
    '[Imported context] Represent ingredients and preparations with identity, family taxonomy, and state (raw, chopped, cooked, etc.).',
    'Ontology direction for retrieval and fusion.',
    'under_validation',
    false,
    array['ontology', 'representation']
  ),
  (
    'b1000000-0000-4000-8000-000000000018',
    'a0000000-0000-4000-8000-000000000002',
    'Positive pairs and hard negatives for training',
    '[Imported context] Contrastive training strategy using positive pairs and hard negatives across kitchen views.',
    'Training methodology note from brief.',
    'proposed',
    false,
    array['training', 'contrastive']
  ),
  (
    'b1000000-0000-4000-8000-000000000019',
    'a0000000-0000-4000-8000-000000000002',
    'Multimodal evidence objects',
    '[Imported context] Structured evidence units combining sensor streams for downstream reasoning.',
    'Supports fusion and auditability.',
    'confirmed_direction',
    false,
    array['evidence', 'fusion']
  ),
  (
    'b1000000-0000-4000-8000-000000000020',
    'a0000000-0000-4000-8000-000000000002',
    'Retrieval-based food identification',
    '[Imported context] Food ID via embedding retrieval over curated kitchen knowledge base.',
    'Alternative/complement to pure classification.',
    'proposed',
    false,
    array['retrieval', 'food-id']
  ),
  (
    'b1000000-0000-4000-8000-000000000021',
    'a0000000-0000-4000-8000-000000000002',
    'REC Chennai collaboration',
    '[Imported context] Academic collaboration context: Rajalakshmi Engineering College (REC), Chennai.',
    'Partnership note from brief — verify contacts separately.',
    'imported_context',
    false,
    array['collaboration', 'rec-chennai']
  ),
  (
    'b1000000-0000-4000-8000-000000000022',
    'a0000000-0000-4000-8000-000000000002',
    'IIT Madras research contact',
    '[Imported context] IIT Madras identified as research/university contact in brief.',
    'imported_context — confirm active engagement in Command Centre.',
    'imported_context',
    false,
    array['collaboration', 'iit-madras']
  ),
  (
    'b1000000-0000-4000-8000-000000000023',
    'a0000000-0000-4000-8000-000000000002',
    'Vallinate company association',
    '[Imported context] KitchenIQ programme operated under Vallinate corporate entity.',
    'Organisational context for IP and product direction.',
    'imported_context',
    false,
    array['vallinate', 'org']
  )
on conflict (id) do nothing;

insert into public.knowledge_sources (knowledge_record_id, label, source_type, citation, metadata)
select
  kr.id,
  'KitchenIQ programme brief (imported)',
  'imported_context',
  'Seeded migration 20241207000005 — not independently verified',
  jsonb_build_object(
    'verification', 'not_independently_verified',
    'imported_at', timezone('utc', now())
  )
from public.knowledge_records kr
where kr.project_id = 'a0000000-0000-4000-8000-000000000002'
  and kr.id between 'b1000000-0000-4000-8000-000000000001' and 'b1000000-0000-4000-8000-000000000023'
  and not exists (
    select 1 from public.knowledge_sources ks
    where ks.knowledge_record_id = kr.id
      and ks.source_type = 'imported_context'
  );

-- ---------------------------------------------------------------------------
-- Architecture components
-- ---------------------------------------------------------------------------

insert into public.architecture_components (id, project_id, parent_id, name, component_type, description)
values
  (
    'c1000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000002',
    null,
    'Smart Cutting Board Edge Unit',
    'subsystem',
    'HX711 + load cell, MEMS accelerometer, local MCU, BLE/Wi-Fi uplink.'
  ),
  (
    'c1000000-0000-4000-8000-000000000002',
    'a0000000-0000-4000-8000-000000000002',
    'c1000000-0000-4000-8000-000000000001',
    'Weighing Channel',
    'module',
    'Single 6–10 kg load cell with HX711.'
  ),
  (
    'c1000000-0000-4000-8000-000000000003',
    'a0000000-0000-4000-8000-000000000002',
    null,
    'KitchenIQ Fusion Service',
    'service',
    'Multimodal fusion, uncertainty routing, evidence store.'
  ),
  (
    'c1000000-0000-4000-8000-000000000004',
    'a0000000-0000-4000-8000-000000000002',
    'c1000000-0000-4000-8000-000000000003',
    'Visual Adapter (DINOv2)',
    'module',
    'Kitchen-domain visual encoder and retrieval index.'
  ),
  (
    'c1000000-0000-4000-8000-000000000005',
    'a0000000-0000-4000-8000-000000000002',
    null,
    'Electrochemical Lab Bench',
    'subsystem',
    'Potentiostat MVP and analyte experiment harness.'
  )
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Research topics
-- ---------------------------------------------------------------------------

insert into public.research_topics (id, project_id, title, description, status)
values
  (
    'd1000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000002',
    'Kitchen-domain visual adaptation',
    'Fine-tune / adapt DINOv2 for Indian home-kitchen scenes and lighting.',
    'under_validation'
  ),
  (
    'd1000000-0000-4000-8000-000000000002',
    'a0000000-0000-4000-8000-000000000002',
    'Electrochemical analyte feasibility',
    'Bench validation of glucose, pH, and sodium sensing pathways.',
    'under_validation'
  ),
  (
    'd1000000-0000-4000-8000-000000000003',
    'a0000000-0000-4000-8000-000000000002',
    'Uncertainty-gated multimodal fusion',
    'Trigger e-nose, NIR, or secondary vision when primary modality uncertainty exceeds threshold.',
    'proposed'
  ),
  (
    'd1000000-0000-4000-8000-000000000004',
    'a0000000-0000-4000-8000-000000000002',
    'Retrieval-based food identification',
    'Embedding index over ingredient identity/family/state representations.',
    'proposed'
  )
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Sample governance decisions (proposed)
-- ---------------------------------------------------------------------------

insert into public.decisions (id, project_id, title, description, rationale, status)
values
  (
    'e1000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000002',
    'Adopt board-only weighing (no pot load cells)',
    'Confirm scope: all mass capture via cutting-board load cell only.',
    'Reduces cost and wash-cycle complexity; aligns with historical decision in brief.',
    'proposed'
  ),
  (
    'e1000000-0000-4000-8000-000000000002',
    'a0000000-0000-4000-8000-000000000002',
    'Standardise on HX711 for weigh front-end',
    'Lock HX711 as default ADC for first production-intent board revision.',
    'Brief confirmed direction; pending EE sign-off.',
    'proposed'
  ),
  (
    'e1000000-0000-4000-8000-000000000003',
    'a0000000-0000-4000-8000-000000000002',
    'Pilot DINOv2 + KitchenIQ adapter for food ID',
    'Run pilot comparing pure classifier vs retrieval hybrid on internal dataset.',
    'De-risk model path before edge deployment.',
    'proposed'
  )
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Milestones
-- ---------------------------------------------------------------------------

insert into public.milestones (id, project_id, title, description, target_date)
values
  (
    'f1000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000002',
    'Cutting board hardware Rev A',
    'Integrated load cell, HX711, MEMS, and data capture firmware.',
    (current_date + interval '90 days')::date
  ),
  (
    'f1000000-0000-4000-8000-000000000002',
    'a0000000-0000-4000-8000-000000000002',
    'Potentiostat MVP characterisation',
    'Lab report on glucose/pH/sodium bench traces.',
    (current_date + interval '120 days')::date
  ),
  (
    'f1000000-0000-4000-8000-000000000003',
    'a0000000-0000-4000-8000-000000000002',
    'Multimodal fusion alpha',
    'End-to-end demo: weight + vision + uncertainty-triggered secondary sensor stub.',
    (current_date + interval '180 days')::date
  )
on conflict (id) do nothing;