export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      access_records: {
        Row: {
          account_role: string | null
          action: string
          agent_id: string | null
          approval_required: boolean
          case_id: string
          configured: boolean
          configured_permission: string | null
          conflict: boolean
          created_at: string
          declared: boolean
          effective_status: Database["public"]["Enums"]["verification_status"]
          environment: string
          evidence_id: string | null
          grant_path: string | null
          id: string
          identity: string
          import_status: string
          intended_purpose: string | null
          is_sensitive: boolean
          observed_activity: string | null
          org_id: string
          resource: string
          system_name: string
        }
        ComputedFields: never
        Insert: {
          account_role?: string | null
          action: string
          agent_id?: string | null
          approval_required?: boolean
          case_id: string
          configured?: boolean
          configured_permission?: string | null
          conflict?: boolean
          created_at?: string
          declared?: boolean
          effective_status?: Database["public"]["Enums"]["verification_status"]
          environment?: string
          evidence_id?: string | null
          grant_path?: string | null
          id?: string
          identity: string
          import_status?: string
          intended_purpose?: string | null
          is_sensitive?: boolean
          observed_activity?: string | null
          org_id: string
          resource: string
          system_name: string
        }
        Update: {
          account_role?: string | null
          action?: string
          agent_id?: string | null
          approval_required?: boolean
          case_id?: string
          configured?: boolean
          configured_permission?: string | null
          conflict?: boolean
          created_at?: string
          declared?: boolean
          effective_status?: Database["public"]["Enums"]["verification_status"]
          environment?: string
          evidence_id?: string | null
          grant_path?: string | null
          id?: string
          identity?: string
          import_status?: string
          intended_purpose?: string | null
          is_sensitive?: boolean
          observed_activity?: string | null
          org_id?: string
          resource?: string
          system_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "access_records_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "access_records_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "audit_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "access_records_evidence_id_fkey"
            columns: ["evidence_id"]
            isOneToOne: false
            referencedRelation: "evidence"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "access_records_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      agents: {
        Row: {
          audit_status: string
          case_id: string | null
          connected_tools: string[]
          created_at: string
          description: string | null
          environment: string | null
          id: string
          identity: string | null
          identity_type: string | null
          intended_actions: string[]
          name: string
          org_id: string
          owner: string | null
          purpose: string | null
          sensitive_actions: string[]
        }
        ComputedFields: never
        Insert: {
          audit_status?: string
          case_id?: string | null
          connected_tools?: string[]
          created_at?: string
          description?: string | null
          environment?: string | null
          id?: string
          identity?: string | null
          identity_type?: string | null
          intended_actions?: string[]
          name: string
          org_id: string
          owner?: string | null
          purpose?: string | null
          sensitive_actions?: string[]
        }
        Update: {
          audit_status?: string
          case_id?: string | null
          connected_tools?: string[]
          created_at?: string
          description?: string | null
          environment?: string | null
          id?: string
          identity?: string | null
          identity_type?: string | null
          intended_actions?: string[]
          name?: string
          org_id?: string
          owner?: string | null
          purpose?: string | null
          sensitive_actions?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "agents_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "audit_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agents_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      approval_controls: {
        Row: {
          access_record_id: string | null
          action: string
          approver: string | null
          audit_record: boolean | null
          bypass_possible: boolean | null
          case_id: string
          covers_exact: boolean | null
          created_at: string
          downstream_enforced: boolean | null
          evidence_id: string | null
          id: string
          independent: boolean | null
          notes: string | null
          org_id: string
          requester: string | null
          result: Database["public"]["Enums"]["verification_status"]
        }
        ComputedFields: never
        Insert: {
          access_record_id?: string | null
          action: string
          approver?: string | null
          audit_record?: boolean | null
          bypass_possible?: boolean | null
          case_id: string
          covers_exact?: boolean | null
          created_at?: string
          downstream_enforced?: boolean | null
          evidence_id?: string | null
          id?: string
          independent?: boolean | null
          notes?: string | null
          org_id: string
          requester?: string | null
          result?: Database["public"]["Enums"]["verification_status"]
        }
        Update: {
          access_record_id?: string | null
          action?: string
          approver?: string | null
          audit_record?: boolean | null
          bypass_possible?: boolean | null
          case_id?: string
          covers_exact?: boolean | null
          created_at?: string
          downstream_enforced?: boolean | null
          evidence_id?: string | null
          id?: string
          independent?: boolean | null
          notes?: string | null
          org_id?: string
          requester?: string | null
          result?: Database["public"]["Enums"]["verification_status"]
        }
        Relationships: [
          {
            foreignKeyName: "approval_controls_access_record_id_fkey"
            columns: ["access_record_id"]
            isOneToOne: false
            referencedRelation: "access_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_controls_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "audit_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_controls_evidence_id_fkey"
            columns: ["evidence_id"]
            isOneToOne: false
            referencedRelation: "evidence"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_controls_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_cases: {
        Row: {
          approval_requirements: string | null
          audit_owner: string | null
          collection_method: string
          created_at: string
          created_by: string | null
          environments: string[]
          excluded_operations: string | null
          excluded_systems: string | null
          id: string
          is_demo: boolean
          operator_id: string | null
          org_id: string
          period_end: string | null
          period_start: string | null
          retention_until: string | null
          reviewer_id: string | null
          scope_approved_at: string | null
          scope_approved_by: string | null
          status: Database["public"]["Enums"]["case_status"]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approval_requirements?: string | null
          audit_owner?: string | null
          collection_method?: string
          created_at?: string
          created_by?: string | null
          environments?: string[]
          excluded_operations?: string | null
          excluded_systems?: string | null
          id?: string
          is_demo?: boolean
          operator_id?: string | null
          org_id: string
          period_end?: string | null
          period_start?: string | null
          retention_until?: string | null
          reviewer_id?: string | null
          scope_approved_at?: string | null
          scope_approved_by?: string | null
          status?: Database["public"]["Enums"]["case_status"]
          title: string
          updated_at?: string
        }
        Update: {
          approval_requirements?: string | null
          audit_owner?: string | null
          collection_method?: string
          created_at?: string
          created_by?: string | null
          environments?: string[]
          excluded_operations?: string | null
          excluded_systems?: string | null
          id?: string
          is_demo?: boolean
          operator_id?: string | null
          org_id?: string
          period_end?: string | null
          period_start?: string | null
          retention_until?: string | null
          reviewer_id?: string | null
          scope_approved_at?: string | null
          scope_approved_by?: string | null
          status?: Database["public"]["Enums"]["case_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_cases_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_events: {
        Row: {
          actor_id: string | null
          case_id: string | null
          created_at: string
          event_type: string
          id: string
          metadata: NonNullable<Json>
          org_id: string
          summary: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          case_id?: string | null
          created_at?: string
          event_type: string
          id?: string
          metadata?: NonNullable<Json>
          org_id: string
          summary: string
        }
        Update: {
          actor_id?: string | null
          case_id?: string | null
          created_at?: string
          event_type?: string
          id?: string
          metadata?: NonNullable<Json>
          org_id?: string
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_events_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "audit_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_events_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_requests: {
        Row: {
          agent_count: string | null
          company: string
          created_at: string
          email: string
          id: string
          message: string | null
          name: string
          role: string | null
        }
        ComputedFields: never
        Insert: {
          agent_count?: string | null
          company: string
          created_at?: string
          email: string
          id?: string
          message?: string | null
          name: string
          role?: string | null
        }
        Update: {
          agent_count?: string | null
          company?: string
          created_at?: string
          email?: string
          id?: string
          message?: string | null
          name?: string
          role?: string | null
        }
        Relationships: []
      }
      audit_rules: {
        Row: {
          code: string
          created_at: string
          description: string
          enabled: boolean
          id: string
          severity: Database["public"]["Enums"]["severity"]
          title: string
          version: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          description: string
          enabled?: boolean
          id?: string
          severity: Database["public"]["Enums"]["severity"]
          title: string
          version?: number
        }
        Update: {
          code?: string
          created_at?: string
          description?: string
          enabled?: boolean
          id?: string
          severity?: Database["public"]["Enums"]["severity"]
          title?: string
          version?: number
        }
        Relationships: []
      }
      connections: {
        Row: {
          authorized_by: string | null
          connector_key: string
          created_at: string
          id: string
          is_demo: boolean
          last_collected_at: string | null
          org_id: string
          scopes: string[]
          status: string
        }
        ComputedFields: never
        Insert: {
          authorized_by?: string | null
          connector_key: string
          created_at?: string
          id?: string
          is_demo?: boolean
          last_collected_at?: string | null
          org_id: string
          scopes?: string[]
          status?: string
        }
        Update: {
          authorized_by?: string | null
          connector_key?: string
          created_at?: string
          id?: string
          is_demo?: boolean
          last_collected_at?: string | null
          org_id?: string
          scopes?: string[]
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "connections_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      evidence: {
        Row: {
          authority: string
          case_id: string
          collected_at: string
          collection_method: string
          created_at: string
          evidence_type: string
          file_hash: string | null
          file_name: string | null
          id: string
          is_synthetic: boolean
          org_id: string
          processing_status: string
          record_count: number
          redaction_status: string
          source_system: string
          storage_path: string | null
          title: string
          uploaded_by: string | null
          window_end: string | null
          window_start: string | null
        }
        ComputedFields: never
        Insert: {
          authority?: string
          case_id: string
          collected_at?: string
          collection_method?: string
          created_at?: string
          evidence_type: string
          file_hash?: string | null
          file_name?: string | null
          id?: string
          is_synthetic?: boolean
          org_id: string
          processing_status?: string
          record_count?: number
          redaction_status?: string
          source_system: string
          storage_path?: string | null
          title: string
          uploaded_by?: string | null
          window_end?: string | null
          window_start?: string | null
        }
        Update: {
          authority?: string
          case_id?: string
          collected_at?: string
          collection_method?: string
          created_at?: string
          evidence_type?: string
          file_hash?: string | null
          file_name?: string | null
          id?: string
          is_synthetic?: boolean
          org_id?: string
          processing_status?: string
          record_count?: number
          redaction_status?: string
          source_system?: string
          storage_path?: string | null
          title?: string
          uploaded_by?: string | null
          window_end?: string | null
          window_start?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "evidence_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "audit_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evidence_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      finding_comments: {
        Row: {
          author_id: string
          body: string
          created_at: string
          finding_id: string
          id: string
          org_id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string
          body: string
          created_at?: string
          finding_id: string
          id?: string
          org_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          finding_id?: string
          id?: string
          org_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "finding_comments_finding_id_fkey"
            columns: ["finding_id"]
            isOneToOne: false
            referencedRelation: "findings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "finding_comments_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      findings: {
        Row: {
          action: string | null
          agent_id: string | null
          business_impact: string | null
          case_id: string
          confidence: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          description: string | null
          due_date: string | null
          evidence_ids: string[]
          evidence_status: Database["public"]["Enums"]["verification_status"]
          fingerprint: string
          id: string
          identity: string | null
          org_id: string
          proposed_owner: string | null
          reasoning: string | null
          recheck_method: string | null
          recommendation: string | null
          resource: string | null
          rule_code: string
          rule_version: number
          severity: Database["public"]["Enums"]["severity"]
          status: Database["public"]["Enums"]["finding_status"]
          system_name: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          action?: string | null
          agent_id?: string | null
          business_impact?: string | null
          case_id: string
          confidence?: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          description?: string | null
          due_date?: string | null
          evidence_ids?: string[]
          evidence_status?: Database["public"]["Enums"]["verification_status"]
          fingerprint: string
          id?: string
          identity?: string | null
          org_id: string
          proposed_owner?: string | null
          reasoning?: string | null
          recheck_method?: string | null
          recommendation?: string | null
          resource?: string | null
          rule_code: string
          rule_version: number
          severity: Database["public"]["Enums"]["severity"]
          status?: Database["public"]["Enums"]["finding_status"]
          system_name?: string | null
          title: string
        }
        Update: {
          action?: string | null
          agent_id?: string | null
          business_impact?: string | null
          case_id?: string
          confidence?: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          description?: string | null
          due_date?: string | null
          evidence_ids?: string[]
          evidence_status?: Database["public"]["Enums"]["verification_status"]
          fingerprint?: string
          id?: string
          identity?: string | null
          org_id?: string
          proposed_owner?: string | null
          reasoning?: string | null
          recheck_method?: string | null
          recommendation?: string | null
          resource?: string | null
          rule_code?: string
          rule_version?: number
          severity?: Database["public"]["Enums"]["severity"]
          status?: Database["public"]["Enums"]["finding_status"]
          system_name?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "findings_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "findings_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "audit_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "findings_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_members: {
        Row: {
          created_at: string
          id: string
          org_id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          org_id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          org_id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          industry: string | null
          is_demo: boolean
          name: string
          primary_contact: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          industry?: string | null
          is_demo?: boolean
          name: string
          primary_contact?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          industry?: string | null
          is_demo?: boolean
          name?: string
          primary_contact?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          title: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          title?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          title?: string | null
        }
        Relationships: []
      }
      remediation_items: {
        Row: {
          case_id: string
          corrective_action: string | null
          created_at: string
          customer_status: string | null
          finding_id: string
          id: string
          org_id: string
          owner: string | null
          recheck_date: string | null
          recheck_evidence: string | null
          reviewer_decision: string | null
          status: Database["public"]["Enums"]["remediation_status"]
          target_date: string | null
        }
        ComputedFields: never
        Insert: {
          case_id: string
          corrective_action?: string | null
          created_at?: string
          customer_status?: string | null
          finding_id: string
          id?: string
          org_id: string
          owner?: string | null
          recheck_date?: string | null
          recheck_evidence?: string | null
          reviewer_decision?: string | null
          status?: Database["public"]["Enums"]["remediation_status"]
          target_date?: string | null
        }
        Update: {
          case_id?: string
          corrective_action?: string | null
          created_at?: string
          customer_status?: string | null
          finding_id?: string
          id?: string
          org_id?: string
          owner?: string | null
          recheck_date?: string | null
          recheck_evidence?: string | null
          reviewer_decision?: string | null
          status?: Database["public"]["Enums"]["remediation_status"]
          target_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "remediation_items_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "audit_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remediation_items_finding_id_fkey"
            columns: ["finding_id"]
            isOneToOne: false
            referencedRelation: "findings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "remediation_items_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      report_revisions: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          case_id: string
          created_at: string
          created_by: string | null
          decision_rationale: string | null
          id: string
          leadership_decision: string | null
          org_id: string
          revision: number
          second_reviewed_by: string | null
          snapshot: NonNullable<Json>
          status: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          case_id: string
          created_at?: string
          created_by?: string | null
          decision_rationale?: string | null
          id?: string
          leadership_decision?: string | null
          org_id: string
          revision: number
          second_reviewed_by?: string | null
          snapshot?: NonNullable<Json>
          status?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          case_id?: string
          created_at?: string
          created_by?: string | null
          decision_rationale?: string | null
          id?: string
          leadership_decision?: string | null
          org_id?: string
          revision?: number
          second_reviewed_by?: string | null
          snapshot?: NonNullable<Json>
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_revisions_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "audit_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "report_revisions_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          case_id: string
          comment: string | null
          created_at: string
          decision: string
          finding_id: string | null
          id: string
          org_id: string
          report_revision_id: string | null
          reviewer_id: string
        }
        ComputedFields: never
        Insert: {
          case_id: string
          comment?: string | null
          created_at?: string
          decision: string
          finding_id?: string | null
          id?: string
          org_id: string
          report_revision_id?: string | null
          reviewer_id?: string
        }
        Update: {
          case_id?: string
          comment?: string | null
          created_at?: string
          decision?: string
          finding_id?: string | null
          id?: string
          org_id?: string
          report_revision_id?: string | null
          reviewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "audit_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_finding_id_fkey"
            columns: ["finding_id"]
            isOneToOne: false
            referencedRelation: "findings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_report_revision_id_fkey"
            columns: ["report_revision_id"]
            isOneToOne: false
            referencedRelation: "report_revisions"
            referencedColumns: ["id"]
          },
        ]
      }
      systems: {
        Row: {
          case_id: string
          category: string | null
          connector_key: string | null
          created_at: string
          id: string
          name: string
          org_id: string
          resources_included: string | null
        }
        ComputedFields: never
        Insert: {
          case_id: string
          category?: string | null
          connector_key?: string | null
          created_at?: string
          id?: string
          name: string
          org_id: string
          resources_included?: string | null
        }
        Update: {
          case_id?: string
          category?: string | null
          connector_key?: string | null
          created_at?: string
          id?: string
          name?: string
          org_id?: string
          resources_included?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "systems_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "audit_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "systems_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_operate: { Args: { _org: string }; Returns: boolean }
      can_review: { Args: { _org: string }; Returns: boolean }
      has_org_role: {
        Args: { _org: string; _role: Database["public"]["Enums"]["app_role"] }
        Returns: boolean
      }
      is_org_member: { Args: { _org: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "operator" | "reviewer" | "viewer"
      case_status:
        | "draft"
        | "scoped"
        | "collecting"
        | "reviewing"
        | "approved"
        | "delivered"
        | "closed"
      finding_status:
        | "proposed"
        | "confirmed"
        | "rejected"
        | "more_evidence"
        | "unknown"
      remediation_status:
        | "open"
        | "customer_working"
        | "evidence_submitted"
        | "recheck_required"
        | "verified_closed"
      severity: "critical" | "high" | "medium" | "low"
      verification_status: "verified" | "reported" | "unknown" | "na"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "operator", "reviewer", "viewer"],
      case_status: [
        "draft",
        "scoped",
        "collecting",
        "reviewing",
        "approved",
        "delivered",
        "closed",
      ],
      finding_status: [
        "proposed",
        "confirmed",
        "rejected",
        "more_evidence",
        "unknown",
      ],
      remediation_status: [
        "open",
        "customer_working",
        "evidence_submitted",
        "recheck_required",
        "verified_closed",
      ],
      severity: ["critical", "high", "medium", "low"],
      verification_status: ["verified", "reported", "unknown", "na"],
    },
  },
} as const
