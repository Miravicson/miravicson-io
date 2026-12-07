export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      awards: {
        Row: {
          awarded_on: string | null;
          awarder: string | null;
          created_at: string;
          id: string;
          is_visible: boolean;
          sort_order: number;
          summary_md: string | null;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          awarded_on?: string | null;
          awarder?: string | null;
          created_at?: string;
          id?: string;
          is_visible?: boolean;
          sort_order?: number;
          summary_md?: string | null;
          title: string;
          updated_at?: string;
        };
        Update: {
          awarded_on?: string | null;
          awarder?: string | null;
          created_at?: string;
          id?: string;
          is_visible?: boolean;
          sort_order?: number;
          summary_md?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      certifications: {
        Row: {
          created_at: string;
          credential_id: string | null;
          id: string;
          is_visible: boolean;
          issued_on: string | null;
          issuer: string | null;
          name: string;
          sort_order: number;
          updated_at: string;
          url: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          credential_id?: string | null;
          id?: string;
          is_visible?: boolean;
          issued_on?: string | null;
          issuer?: string | null;
          name: string;
          sort_order?: number;
          updated_at?: string;
          url?: string | null;
        };
        Update: {
          created_at?: string;
          credential_id?: string | null;
          id?: string;
          is_visible?: boolean;
          issued_on?: string | null;
          issuer?: string | null;
          name?: string;
          sort_order?: number;
          updated_at?: string;
          url?: string | null;
        };
        Relationships: [];
      };
      cv_lens_weights: {
        Row: {
          lens_id: string;
          tag_id: string;
          weight: number;
        };
        ComputedFields: never;
        Insert: {
          lens_id: string;
          tag_id: string;
          weight: number;
        };
        Update: {
          lens_id?: string;
          tag_id?: string;
          weight?: number;
        };
        Relationships: [
          {
            foreignKeyName: "cv_lens_weights_lens_id_fkey";
            columns: ["lens_id"];
            isOneToOne: false;
            referencedRelation: "cv_lenses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cv_lens_weights_tag_id_fkey";
            columns: ["tag_id"];
            isOneToOne: false;
            referencedRelation: "tags";
            referencedColumns: ["id"];
          },
        ];
      };
      cv_lenses: {
        Row: {
          created_at: string;
          headline: string | null;
          id: string;
          is_default: boolean;
          slug: string;
          sort_order: number;
          summary_md: string | null;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          headline?: string | null;
          id?: string;
          is_default?: boolean;
          slug: string;
          sort_order?: number;
          summary_md?: string | null;
          title: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          headline?: string | null;
          id?: string;
          is_default?: boolean;
          slug?: string;
          sort_order?: number;
          summary_md?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      cv_variants: {
        Row: {
          company: string | null;
          created_at: string;
          id: string;
          job_description: string | null;
          job_title: string | null;
          lens_id: string | null;
          model: string | null;
          name: string;
          overrides: NonNullable<Json>;
          requirements: NonNullable<Json>;
          selection: NonNullable<Json>;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          company?: string | null;
          created_at?: string;
          id?: string;
          job_description?: string | null;
          job_title?: string | null;
          lens_id?: string | null;
          model?: string | null;
          name: string;
          overrides?: NonNullable<Json>;
          requirements?: NonNullable<Json>;
          selection?: NonNullable<Json>;
          updated_at?: string;
        };
        Update: {
          company?: string | null;
          created_at?: string;
          id?: string;
          job_description?: string | null;
          job_title?: string | null;
          lens_id?: string | null;
          model?: string | null;
          name?: string;
          overrides?: NonNullable<Json>;
          requirements?: NonNullable<Json>;
          selection?: NonNullable<Json>;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cv_variants_lens_id_fkey";
            columns: ["lens_id"];
            isOneToOne: false;
            referencedRelation: "cv_lenses";
            referencedColumns: ["id"];
          },
        ];
      };
      education: {
        Row: {
          area: string | null;
          courses: string[];
          created_at: string;
          end_date: string | null;
          id: string;
          institution: string;
          is_visible: boolean;
          score: string | null;
          sort_order: number;
          start_date: string | null;
          study_type: string | null;
          updated_at: string;
          url: string | null;
        };
        ComputedFields: never;
        Insert: {
          area?: string | null;
          courses?: string[];
          created_at?: string;
          end_date?: string | null;
          id?: string;
          institution: string;
          is_visible?: boolean;
          score?: string | null;
          sort_order?: number;
          start_date?: string | null;
          study_type?: string | null;
          updated_at?: string;
          url?: string | null;
        };
        Update: {
          area?: string | null;
          courses?: string[];
          created_at?: string;
          end_date?: string | null;
          id?: string;
          institution?: string;
          is_visible?: boolean;
          score?: string | null;
          sort_order?: number;
          start_date?: string | null;
          study_type?: string | null;
          updated_at?: string;
          url?: string | null;
        };
        Relationships: [];
      };
      experience_highlights: {
        Row: {
          created_at: string;
          experience_id: string;
          id: string;
          impact: string | null;
          metric: string | null;
          priority: number;
          sort_order: number;
          text_md: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          experience_id: string;
          id?: string;
          impact?: string | null;
          metric?: string | null;
          priority?: number;
          sort_order?: number;
          text_md: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          experience_id?: string;
          id?: string;
          impact?: string | null;
          metric?: string | null;
          priority?: number;
          sort_order?: number;
          text_md?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "experience_highlights_experience_id_fkey";
            columns: ["experience_id"];
            isOneToOne: false;
            referencedRelation: "experiences";
            referencedColumns: ["id"];
          },
        ];
      };
      experience_skills: {
        Row: {
          experience_id: string;
          note: string | null;
          skill_id: string;
        };
        ComputedFields: never;
        Insert: {
          experience_id: string;
          note?: string | null;
          skill_id: string;
        };
        Update: {
          experience_id?: string;
          note?: string | null;
          skill_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "experience_skills_experience_id_fkey";
            columns: ["experience_id"];
            isOneToOne: false;
            referencedRelation: "experiences";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "experience_skills_skill_id_fkey";
            columns: ["skill_id"];
            isOneToOne: false;
            referencedRelation: "skills";
            referencedColumns: ["id"];
          },
        ];
      };
      experiences: {
        Row: {
          created_at: string;
          employment_type: Database["public"]["Enums"]["employment_type"];
          end_date: string | null;
          id: string;
          is_visible: boolean;
          location: string | null;
          organization_id: string;
          sort_order: number;
          start_date: string;
          summary_md: string | null;
          title: string;
          updated_at: string;
          work_mode: Database["public"]["Enums"]["work_mode"] | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          employment_type?: Database["public"]["Enums"]["employment_type"];
          end_date?: string | null;
          id?: string;
          is_visible?: boolean;
          location?: string | null;
          organization_id: string;
          sort_order?: number;
          start_date: string;
          summary_md?: string | null;
          title: string;
          updated_at?: string;
          work_mode?: Database["public"]["Enums"]["work_mode"] | null;
        };
        Update: {
          created_at?: string;
          employment_type?: Database["public"]["Enums"]["employment_type"];
          end_date?: string | null;
          id?: string;
          is_visible?: boolean;
          location?: string | null;
          organization_id?: string;
          sort_order?: number;
          start_date?: string;
          summary_md?: string | null;
          title?: string;
          updated_at?: string;
          work_mode?: Database["public"]["Enums"]["work_mode"] | null;
        };
        Relationships: [
          {
            foreignKeyName: "experiences_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      highlight_skills: {
        Row: {
          highlight_id: string;
          skill_id: string;
        };
        ComputedFields: never;
        Insert: {
          highlight_id: string;
          skill_id: string;
        };
        Update: {
          highlight_id?: string;
          skill_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "highlight_skills_highlight_id_fkey";
            columns: ["highlight_id"];
            isOneToOne: false;
            referencedRelation: "experience_highlights";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "highlight_skills_skill_id_fkey";
            columns: ["skill_id"];
            isOneToOne: false;
            referencedRelation: "skills";
            referencedColumns: ["id"];
          },
        ];
      };
      languages: {
        Row: {
          created_at: string;
          fluency: string | null;
          id: string;
          language: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          fluency?: string | null;
          id?: string;
          language: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          fluency?: string | null;
          id?: string;
          language?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      media: {
        Row: {
          alt: string;
          bucket: string | null;
          caption: string | null;
          checksum: string | null;
          created_at: string;
          external_url: string | null;
          height: number | null;
          id: string;
          mime: string | null;
          path: string | null;
          provider: Database["public"]["Enums"]["media_provider"];
          size_bytes: number | null;
          updated_at: string;
          width: number | null;
        };
        ComputedFields: never;
        Insert: {
          alt?: string;
          bucket?: string | null;
          caption?: string | null;
          checksum?: string | null;
          created_at?: string;
          external_url?: string | null;
          height?: number | null;
          id?: string;
          mime?: string | null;
          path?: string | null;
          provider?: Database["public"]["Enums"]["media_provider"];
          size_bytes?: number | null;
          updated_at?: string;
          width?: number | null;
        };
        Update: {
          alt?: string;
          bucket?: string | null;
          caption?: string | null;
          checksum?: string | null;
          created_at?: string;
          external_url?: string | null;
          height?: number | null;
          id?: string;
          mime?: string | null;
          path?: string | null;
          provider?: Database["public"]["Enums"]["media_provider"];
          size_bytes?: number | null;
          updated_at?: string;
          width?: number | null;
        };
        Relationships: [];
      };
      organizations: {
        Row: {
          created_at: string;
          description_md: string | null;
          id: string;
          industry: string | null;
          location: string | null;
          logo_id: string | null;
          name: string;
          updated_at: string;
          url: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description_md?: string | null;
          id?: string;
          industry?: string | null;
          location?: string | null;
          logo_id?: string | null;
          name: string;
          updated_at?: string;
          url?: string | null;
        };
        Update: {
          created_at?: string;
          description_md?: string | null;
          id?: string;
          industry?: string | null;
          location?: string | null;
          logo_id?: string | null;
          name?: string;
          updated_at?: string;
          url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "organizations_logo_id_fkey";
            columns: ["logo_id"];
            isOneToOne: false;
            referencedRelation: "media";
            referencedColumns: ["id"];
          },
        ];
      };
      post_revisions: {
        Row: {
          body_md: string;
          created_at: string;
          id: string;
          note: string | null;
          post_id: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          body_md: string;
          created_at?: string;
          id?: string;
          note?: string | null;
          post_id: string;
          title: string;
        };
        Update: {
          body_md?: string;
          created_at?: string;
          id?: string;
          note?: string | null;
          post_id?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "post_revisions_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
        ];
      };
      post_skills: {
        Row: {
          post_id: string;
          skill_id: string;
        };
        ComputedFields: never;
        Insert: {
          post_id: string;
          skill_id: string;
        };
        Update: {
          post_id?: string;
          skill_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "post_skills_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "post_skills_skill_id_fkey";
            columns: ["skill_id"];
            isOneToOne: false;
            referencedRelation: "skills";
            referencedColumns: ["id"];
          },
        ];
      };
      post_slug_redirects: {
        Row: {
          created_at: string;
          old_slug: string;
          post_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          old_slug: string;
          post_id: string;
        };
        Update: {
          created_at?: string;
          old_slug?: string;
          post_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "post_slug_redirects_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
        ];
      };
      post_tags: {
        Row: {
          post_id: string;
          sort_order: number;
          tag_id: string;
        };
        ComputedFields: never;
        Insert: {
          post_id: string;
          sort_order?: number;
          tag_id: string;
        };
        Update: {
          post_id?: string;
          sort_order?: number;
          tag_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "post_tags_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "post_tags_tag_id_fkey";
            columns: ["tag_id"];
            isOneToOne: false;
            referencedRelation: "tags";
            referencedColumns: ["id"];
          },
        ];
      };
      posts: {
        Row: {
          body_md: string;
          canonical_url: string | null;
          content_updated_at: string | null;
          cover_alt: string | null;
          cover_id: string | null;
          created_at: string;
          excerpt: string | null;
          featured_rank: number | null;
          has_code: boolean;
          has_mermaid: boolean;
          id: string;
          is_featured: boolean;
          noindex: boolean;
          og_image_id: string | null;
          published_at: string | null;
          reading_time_min: number | null;
          search: unknown;
          seo_description: string | null;
          seo_title: string | null;
          series_id: string | null;
          series_order: number | null;
          show_on_cv: boolean;
          show_toc: boolean;
          slug: string;
          status: Database["public"]["Enums"]["post_status"];
          subtitle: string | null;
          title: string;
          updated_at: string;
          word_count: number | null;
        };
        ComputedFields: never;
        Insert: {
          body_md?: string;
          canonical_url?: string | null;
          content_updated_at?: string | null;
          cover_alt?: string | null;
          cover_id?: string | null;
          created_at?: string;
          excerpt?: string | null;
          featured_rank?: number | null;
          has_code?: boolean;
          has_mermaid?: boolean;
          id?: string;
          is_featured?: boolean;
          noindex?: boolean;
          og_image_id?: string | null;
          published_at?: string | null;
          reading_time_min?: number | null;
          search?: never;
          seo_description?: string | null;
          seo_title?: string | null;
          series_id?: string | null;
          series_order?: number | null;
          show_on_cv?: boolean;
          show_toc?: boolean;
          slug: string;
          status?: Database["public"]["Enums"]["post_status"];
          subtitle?: string | null;
          title: string;
          updated_at?: string;
          word_count?: number | null;
        };
        Update: {
          body_md?: string;
          canonical_url?: string | null;
          content_updated_at?: string | null;
          cover_alt?: string | null;
          cover_id?: string | null;
          created_at?: string;
          excerpt?: string | null;
          featured_rank?: number | null;
          has_code?: boolean;
          has_mermaid?: boolean;
          id?: string;
          is_featured?: boolean;
          noindex?: boolean;
          og_image_id?: string | null;
          published_at?: string | null;
          reading_time_min?: number | null;
          search?: never;
          seo_description?: string | null;
          seo_title?: string | null;
          series_id?: string | null;
          series_order?: number | null;
          show_on_cv?: boolean;
          show_toc?: boolean;
          slug?: string;
          status?: Database["public"]["Enums"]["post_status"];
          subtitle?: string | null;
          title?: string;
          updated_at?: string;
          word_count?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "posts_cover_id_fkey";
            columns: ["cover_id"];
            isOneToOne: false;
            referencedRelation: "media";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posts_og_image_id_fkey";
            columns: ["og_image_id"];
            isOneToOne: false;
            referencedRelation: "media";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posts_series_id_fkey";
            columns: ["series_id"];
            isOneToOne: false;
            referencedRelation: "series";
            referencedColumns: ["id"];
          },
        ];
      };
      profile: {
        Row: {
          about_md: string;
          about_title: string | null;
          avatar_id: string | null;
          avatar_small_id: string | null;
          created_at: string;
          current_project: string | null;
          current_project_url: string | null;
          designation: string;
          email: string | null;
          github_username: string | null;
          headline: string | null;
          id: boolean;
          location: string | null;
          name: string;
          resume_id: string | null;
          resume_url: string | null;
          seo: NonNullable<Json>;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          about_md?: string;
          about_title?: string | null;
          avatar_id?: string | null;
          avatar_small_id?: string | null;
          created_at?: string;
          current_project?: string | null;
          current_project_url?: string | null;
          designation?: string;
          email?: string | null;
          github_username?: string | null;
          headline?: string | null;
          id?: boolean;
          location?: string | null;
          name: string;
          resume_id?: string | null;
          resume_url?: string | null;
          seo?: NonNullable<Json>;
          updated_at?: string;
        };
        Update: {
          about_md?: string;
          about_title?: string | null;
          avatar_id?: string | null;
          avatar_small_id?: string | null;
          created_at?: string;
          current_project?: string | null;
          current_project_url?: string | null;
          designation?: string;
          email?: string | null;
          github_username?: string | null;
          headline?: string | null;
          id?: boolean;
          location?: string | null;
          name?: string;
          resume_id?: string | null;
          resume_url?: string | null;
          seo?: NonNullable<Json>;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profile_avatar_id_fkey";
            columns: ["avatar_id"];
            isOneToOne: false;
            referencedRelation: "media";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profile_avatar_small_id_fkey";
            columns: ["avatar_small_id"];
            isOneToOne: false;
            referencedRelation: "media";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profile_resume_id_fkey";
            columns: ["resume_id"];
            isOneToOne: false;
            referencedRelation: "media";
            referencedColumns: ["id"];
          },
        ];
      };
      profile_private: {
        Row: {
          address: string | null;
          id: boolean;
          phone: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          address?: string | null;
          id?: boolean;
          phone?: string | null;
          updated_at?: string;
        };
        Update: {
          address?: string | null;
          id?: boolean;
          phone?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      project_highlights: {
        Row: {
          created_at: string;
          id: string;
          metric: string | null;
          priority: number;
          project_id: string;
          sort_order: number;
          text_md: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          metric?: string | null;
          priority?: number;
          project_id: string;
          sort_order?: number;
          text_md: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          metric?: string | null;
          priority?: number;
          project_id?: string;
          sort_order?: number;
          text_md?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "project_highlights_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
        ];
      };
      project_skills: {
        Row: {
          project_id: string;
          skill_id: string;
        };
        ComputedFields: never;
        Insert: {
          project_id: string;
          skill_id: string;
        };
        Update: {
          project_id?: string;
          skill_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "project_skills_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "projects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "project_skills_skill_id_fkey";
            columns: ["skill_id"];
            isOneToOne: false;
            referencedRelation: "skills";
            referencedColumns: ["id"];
          },
        ];
      };
      projects: {
        Row: {
          cover_image_id: string | null;
          created_at: string;
          end_date: string | null;
          id: string;
          image_id: string | null;
          is_featured: boolean;
          is_visible: boolean;
          repo_url: string | null;
          role: string | null;
          slug: string;
          sort_order: number;
          start_date: string | null;
          summary_md: string | null;
          title: string;
          updated_at: string;
          url: string | null;
        };
        ComputedFields: never;
        Insert: {
          cover_image_id?: string | null;
          created_at?: string;
          end_date?: string | null;
          id?: string;
          image_id?: string | null;
          is_featured?: boolean;
          is_visible?: boolean;
          repo_url?: string | null;
          role?: string | null;
          slug: string;
          sort_order?: number;
          start_date?: string | null;
          summary_md?: string | null;
          title: string;
          updated_at?: string;
          url?: string | null;
        };
        Update: {
          cover_image_id?: string | null;
          created_at?: string;
          end_date?: string | null;
          id?: string;
          image_id?: string | null;
          is_featured?: boolean;
          is_visible?: boolean;
          repo_url?: string | null;
          role?: string | null;
          slug?: string;
          sort_order?: number;
          start_date?: string | null;
          summary_md?: string | null;
          title?: string;
          updated_at?: string;
          url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "projects_cover_image_id_fkey";
            columns: ["cover_image_id"];
            isOneToOne: false;
            referencedRelation: "media";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "projects_image_id_fkey";
            columns: ["image_id"];
            isOneToOne: false;
            referencedRelation: "media";
            referencedColumns: ["id"];
          },
        ];
      };
      series: {
        Row: {
          cover_id: string | null;
          created_at: string;
          description_md: string | null;
          id: string;
          slug: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          cover_id?: string | null;
          created_at?: string;
          description_md?: string | null;
          id?: string;
          slug: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          cover_id?: string | null;
          created_at?: string;
          description_md?: string | null;
          id?: string;
          slug?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "series_cover_id_fkey";
            columns: ["cover_id"];
            isOneToOne: false;
            referencedRelation: "media";
            referencedColumns: ["id"];
          },
        ];
      };
      skill_tags: {
        Row: {
          skill_id: string;
          tag_id: string;
        };
        ComputedFields: never;
        Insert: {
          skill_id: string;
          tag_id: string;
        };
        Update: {
          skill_id?: string;
          tag_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "skill_tags_skill_id_fkey";
            columns: ["skill_id"];
            isOneToOne: false;
            referencedRelation: "skills";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "skill_tags_tag_id_fkey";
            columns: ["tag_id"];
            isOneToOne: false;
            referencedRelation: "tags";
            referencedColumns: ["id"];
          },
        ];
      };
      skills: {
        Row: {
          aliases: string[];
          created_at: string;
          description_md: string | null;
          icon: string | null;
          id: string;
          kind: Database["public"]["Enums"]["skill_kind"];
          name: string;
          proficiency: number | null;
          show_in_tech_stack: boolean;
          slug: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          aliases?: string[];
          created_at?: string;
          description_md?: string | null;
          icon?: string | null;
          id?: string;
          kind?: Database["public"]["Enums"]["skill_kind"];
          name: string;
          proficiency?: number | null;
          show_in_tech_stack?: boolean;
          slug: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          aliases?: string[];
          created_at?: string;
          description_md?: string | null;
          icon?: string | null;
          id?: string;
          kind?: Database["public"]["Enums"]["skill_kind"];
          name?: string;
          proficiency?: number | null;
          show_in_tech_stack?: boolean;
          slug?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      social_links: {
        Row: {
          created_at: string;
          icon: string | null;
          id: string;
          label: string;
          network: string;
          show_in_footer: boolean;
          show_in_header: boolean;
          show_on_cv: boolean;
          sort_order: number;
          updated_at: string;
          url: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          icon?: string | null;
          id?: string;
          label: string;
          network: string;
          show_in_footer?: boolean;
          show_in_header?: boolean;
          show_on_cv?: boolean;
          sort_order?: number;
          updated_at?: string;
          url: string;
        };
        Update: {
          created_at?: string;
          icon?: string | null;
          id?: string;
          label?: string;
          network?: string;
          show_in_footer?: boolean;
          show_in_header?: boolean;
          show_on_cv?: boolean;
          sort_order?: number;
          updated_at?: string;
          url?: string;
        };
        Relationships: [];
      };
      tags: {
        Row: {
          created_at: string;
          description: string | null;
          group: Database["public"]["Enums"]["tag_group"];
          id: string;
          name: string;
          slug: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          group: Database["public"]["Enums"]["tag_group"];
          id?: string;
          name: string;
          slug: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          group?: Database["public"]["Enums"]["tag_group"];
          id?: string;
          name?: string;
          slug?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      volunteering: {
        Row: {
          created_at: string;
          end_date: string | null;
          id: string;
          is_visible: boolean;
          organization: string;
          position: string | null;
          sort_order: number;
          start_date: string | null;
          summary_md: string | null;
          updated_at: string;
          url: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          end_date?: string | null;
          id?: string;
          is_visible?: boolean;
          organization: string;
          position?: string | null;
          sort_order?: number;
          start_date?: string | null;
          summary_md?: string | null;
          updated_at?: string;
          url?: string | null;
        };
        Update: {
          created_at?: string;
          end_date?: string | null;
          id?: string;
          is_visible?: boolean;
          organization?: string;
          position?: string | null;
          sort_order?: number;
          start_date?: string | null;
          summary_md?: string | null;
          updated_at?: string;
          url?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      apply_default_skill_tags: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      next_scheduled_post_at: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
    };
    Enums: {
      employment_type:
        | "full_time"
        | "part_time"
        | "contract"
        | "freelance"
        | "internship";
      media_provider: "supabase" | "s3" | "external";
      post_status: "draft" | "scheduled" | "published" | "archived";
      skill_kind: "technical" | "non_technical";
      tag_group: "domain" | "category" | "topic";
      work_mode: "remote" | "hybrid" | "onsite";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      employment_type: [
        "full_time",
        "part_time",
        "contract",
        "freelance",
        "internship",
      ],
      media_provider: ["supabase", "s3", "external"],
      post_status: ["draft", "scheduled", "published", "archived"],
      skill_kind: ["technical", "non_technical"],
      tag_group: ["domain", "category", "topic"],
      work_mode: ["remote", "hybrid", "onsite"],
    },
  },
} as const;
