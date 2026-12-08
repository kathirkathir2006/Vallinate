export type KnowledgeStatus =
  | "confirmed_direction"
  | "proposed"
  | "under_validation"
  | "historical_decision"
  | "hypothesis"
  | "superseded"
  | "imported_context";

export type DecisionStatus =
  | "proposed"
  | "under_review"
  | "approved"
  | "rejected"
  | "superseded";

export type ExperimentStatus =
  | "planned"
  | "in_progress"
  | "completed"
  | "abandoned";

export type TaskStatus =
  | "todo"
  | "in_progress"
  | "blocked"
  | "done"
  | "cancelled";

export type InvitationStatus = "pending" | "accepted" | "revoked" | "expired";

export type MessageRole = "user" | "assistant" | "system" | "tool";

export type OrganisationRole =
  | "owner"
  | "administrator"
  | "academic_advisor"
  | "research_contributor"
  | "intern"
  | "viewer";

export type Profile = {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type Organisation = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type KnowledgeRecord = {
  id: string;
  project_id: string;
  title: string;
  summary: string | null;
  body: string | null;
  status: KnowledgeStatus;
  confidential: boolean;
  tags: string[];
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type Document = {
  id: string;
  project_id: string;
  title: string;
  storage_bucket: string;
  storage_path: string;
  mime_type: string | null;
  byte_size: number | null;
  confidential: boolean;
  uploaded_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type Prompt = {
  id: string;
  project_id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type PromptVersion = {
  id: string;
  prompt_id: string;
  version: number;
  content: string;
  created_by: string | null;
  created_at: string;
};

export type Decision = {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  rationale: string | null;
  status: DecisionStatus;
  confidential: boolean;
  approved_at: string | null;
  approved_by: string | null;
  superseded_by_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type Experiment = {
  id: string;
  project_id: string;
  research_topic_id: string | null;
  title: string;
  hypothesis: string | null;
  status: ExperimentStatus;
  confidential: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type Task = {
  id: string;
  project_id: string;
  milestone_id: string | null;
  assignee_id: string | null;
  title: string;
  description: string | null;
  status: TaskStatus;
  confidential: boolean;
  due_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type Milestone = {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  target_date: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type ArchitectureComponent = {
  id: string;
  project_id: string;
  parent_id: string | null;
  name: string;
  component_type: string;
  description: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type Conversation = {
  id: string;
  project_id: string;
  user_id: string;
  title: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

export type Message = {
  id: string;
  conversation_id: string;
  role: MessageRole;
  content: string;
  metadata: Record<string, unknown>;
  created_at: string;
};

export type Invitation = {
  id: string;
  organisation_id: string;
  email: string;
  role: OrganisationRole;
  invited_by: string | null;
  status: InvitationStatus;
  token_hash: string | null;
  expires_at: string | null;
  accepted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Comment = {
  id: string;
  project_id: string;
  author_id: string;
  entity_type: string;
  entity_id: string;
  body: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};