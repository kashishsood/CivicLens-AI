export type UserRole = 'citizen' | 'authority' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: string;
}

export type ComplaintStatus = 'submitted' | 'verified' | 'assigned' | 'in_progress' | 'resolved' | 'rejected';
export type SeverityLevel = 'low' | 'medium' | 'high' | 'critical';

export interface Detection {
  id?: number;
  class_name: string;
  confidence: number;
  bbox: [number, number, number, number]; // [x1, y1, x2, y2]
  area_ratio: number;
}

export interface Report {
  id: number;
  reporter_id: number;
  reporter_name?: string;
  image_path?: string;
  description?: string;
  created_at: string;
}

export interface StatusHistory {
  id: number;
  old_status?: string;
  new_status: string;
  changed_by: number;
  changed_by_name?: string;
  note?: string;
  created_at: string;
}

export interface PriorityBreakdownComponent {
  weight: number;
  score: number;
  weighted_points: number;
  report_count?: number;
  days_open?: number;
  issue_type?: string;
}

export interface PriorityBreakdown {
  priority_score: number;
  summary: string;
  components: {
    severity: PriorityBreakdownComponent;
    public_impact: PriorityBreakdownComponent;
    frequency: PriorityBreakdownComponent;
    age: PriorityBreakdownComponent;
    issue_urgency: PriorityBreakdownComponent;
  };
}

export interface Complaint {
  id: number;
  reporter_id: number;
  reporter_name?: string;
  issue_type: string;
  description?: string;
  image_path: string;
  latitude: number;
  longitude: number;
  address_text?: string;
  severity_level: SeverityLevel;
  severity_score: number;
  severity_explanation?: string;
  priority_score: number;
  priority_breakdown?: PriorityBreakdown;
  status: ComplaintStatus;
  report_count: number;
  detection_confidence: number;
  assigned_to?: number;
  assignee_name?: string;
  resolved_image_path?: string;
  created_at: string;
  updated_at: string;
  resolved_at?: string;
  detections: Detection[];
  reports: Report[];
  status_history: StatusHistory[];
}

export interface ComplaintPreview {
  issue_type: string;
  detection_confidence: number;
  detections: Detection[];
  severity_level: SeverityLevel;
  severity_score: number;
  severity_explanation: string;
  priority_score: number;
  priority_breakdown: PriorityBreakdown;
}

export interface ComplaintCreateResponse {
  is_duplicate: boolean;
  message: string;
  master_complaint_id: number;
  complaint: Complaint;
}

export interface SummaryAnalytics {
  total_complaints: number;
  open_complaints: number;
  critical_complaints: number;
  resolved_this_week: number;
  avg_resolution_hours: number;
  duplicates_prevented: number;
  by_status: Record<string, number>;
  by_issue_type: Record<string, number>;
  by_severity: Record<string, number>;
}

export interface HeatmapPoint {
  id: number;
  lat: number;
  lon: number;
  priority_score: number;
  severity_level: SeverityLevel;
  issue_type: string;
}

export interface TrendPoint {
  date: string;
  created_count: number;
  resolved_count: number;
}
