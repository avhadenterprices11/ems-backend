export interface Form {
  id?: number;
  name: string;
  description?: string;
  type: string;
  status: string;
  owner?: string;
  workflow_enabled: boolean;
  assignment_type: string;
  assignment_config?: any;
  created_at?: Date;
  updated_at?: Date;
  deleted_at?: Date | null;
}

export interface FormField {
  id?: number;
  form_id: number;
  type: string;
  label: string;
  required: boolean;
  placeholder?: string;
  validation_rules?: any;
  is_pii: boolean;
  editable_by?: any;
  order: number;
  created_at?: Date;
  updated_at?: Date;
}

export interface WorkflowStage {
  id?: number;
  form_id: number;
  name: string;
  roles?: any;
  approval_required: boolean;
  order: number;
  created_at?: Date;
  updated_at?: Date;
}
