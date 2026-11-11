export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Table<Row, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

type Visibility = "private" | "followers" | "public";
type FollowStatus = "pending" | "accepted";
type CommentTag = "form_tip" | "encouragement" | "nutrition_idea";
type PostKind = "lift" | "pr" | "bodyweight" | "checkin" | "milestone" | "goal";
type GoalType = "strength" | "hypertrophy" | "fat_loss" | "recomp" | "general";
export type LogCategory = "weightlifting" | "calisthenics" | "cardio" | "mobility";
type WellnessFeeling = "great" | "ok" | "tired";

export type Database = {
  public: {
    Tables: {
      profiles: Table<
        {
          id: string;
          username: string;
          display_name: string;
          bio: string;
          avatar_url: string | null;
          onboarded: boolean;
          created_at: string;
        },
        {
          id: string;
          username: string;
          display_name?: string;
          bio?: string;
          avatar_url?: string | null;
          onboarded?: boolean;
          created_at?: string;
        },
        {
          id?: string;
          username?: string;
          display_name?: string;
          bio?: string;
          avatar_url?: string | null;
          onboarded?: boolean;
          created_at?: string;
        }
      >;
      profile_settings: Table<
        {
          user_id: string;
          goal_type: GoalType;
          goal_text: string;
          target_bodyweight_kg: number | null;
          target_date: string | null;
          default_visibility: Visibility;
          hide_absolute_kg: boolean;
          updated_at: string;
        },
        {
          user_id: string;
          goal_type?: GoalType;
          goal_text?: string;
          target_bodyweight_kg?: number | null;
          target_date?: string | null;
          default_visibility?: Visibility;
          hide_absolute_kg?: boolean;
          updated_at?: string;
        },
        {
          goal_type?: GoalType;
          goal_text?: string;
          target_bodyweight_kg?: number | null;
          target_date?: string | null;
          default_visibility?: Visibility;
          hide_absolute_kg?: boolean;
          updated_at?: string;
        }
      >;
      exercises: Table<
        { id: number; slug: string; name: string; category: string },
        { id: number; slug: string; name: string; category: string },
        { id?: number; slug?: string; name?: string; category?: string }
      >;
      plans: Table<
        {
          id: string;
          user_id: string;
          name: string;
          weekdays: number[];
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          user_id?: string;
          name: string;
          weekdays?: number[];
          created_at?: string;
          updated_at?: string;
        },
        {
          name?: string;
          weekdays?: number[];
          updated_at?: string;
        }
      >;
      plan_items: Table<
        {
          id: string;
          plan_id: string;
          user_id: string;
          position: number;
          category: LogCategory;
          exercise_id: number | null;
          activity_name: string | null;
          target_sets: number | null;
          target_reps: number | null;
          target_weight_kg: number | null;
          target_minutes: number | null;
          target_distance_km: number | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          plan_id: string;
          user_id?: string;
          position?: number;
          category: LogCategory;
          exercise_id?: number | null;
          activity_name?: string | null;
          target_sets?: number | null;
          target_reps?: number | null;
          target_weight_kg?: number | null;
          target_minutes?: number | null;
          target_distance_km?: number | null;
          created_at?: string;
          updated_at?: string;
        },
        {
          plan_id?: string;
          position?: number;
          category?: LogCategory;
          exercise_id?: number | null;
          activity_name?: string | null;
          target_sets?: number | null;
          target_reps?: number | null;
          target_weight_kg?: number | null;
          target_minutes?: number | null;
          target_distance_km?: number | null;
          updated_at?: string;
        }
      >;
      plan_item_checks: Table<
        {
          id: string;
          plan_item_id: string;
          user_id: string;
          completed_on: string;
          created_at: string;
        },
        {
          id?: string;
          plan_item_id: string;
          user_id?: string;
          completed_on?: string;
          created_at?: string;
        },
        { completed_on?: string }
      >;
      lift_logs: Table<
        {
          id: string;
          user_id: string;
          category: LogCategory;
          exercise_id: number | null;
          activity_name: string | null;
          performed_on: string;
          sets: number | null;
          reps: number | null;
          weight_kg: number | null;
          e1rm_kg: number | null;
          duration_minutes: number | null;
          distance_km: number | null;
          checkin_id: string | null;
          note: string | null;
          created_at: string;
        },
        {
          id?: string;
          user_id?: string;
          category?: LogCategory;
          exercise_id?: number | null;
          activity_name?: string | null;
          performed_on?: string;
          sets?: number | null;
          reps?: number | null;
          weight_kg?: number | null;
          duration_minutes?: number | null;
          distance_km?: number | null;
          checkin_id?: string | null;
          note?: string | null;
          created_at?: string;
        },
        {
          category?: LogCategory;
          exercise_id?: number | null;
          activity_name?: string | null;
          performed_on?: string;
          sets?: number | null;
          reps?: number | null;
          weight_kg?: number | null;
          duration_minutes?: number | null;
          distance_km?: number | null;
          checkin_id?: string | null;
          note?: string | null;
        }
      >;
      body_logs: Table<
        {
          id: string;
          user_id: string;
          logged_on: string;
          weight_kg: number;
          checkin_id: string | null;
          created_at: string;
        },
        {
          id?: string;
          user_id?: string;
          logged_on: string;
          weight_kg: number;
          checkin_id?: string | null;
          created_at?: string;
        },
        { logged_on?: string; weight_kg?: number; checkin_id?: string | null }
      >;
      follows: Table<
        {
          follower_id: string;
          followee_id: string;
          status: FollowStatus;
          created_at: string;
          responded_at: string | null;
        },
        {
          follower_id: string;
          followee_id: string;
          status?: FollowStatus;
          created_at?: string;
          responded_at?: string | null;
        },
        { status?: FollowStatus; responded_at?: string | null }
      >;
      checkins: Table<
        {
          id: string;
          user_id: string;
          checkin_date: string;
          photo_path: string;
          visibility: Visibility;
          created_at: string;
        },
        {
          id?: string;
          user_id?: string;
          checkin_date?: string;
          photo_path: string;
          visibility?: Visibility;
          created_at?: string;
        },
        { checkin_date?: string; photo_path?: string; visibility?: Visibility }
      >;
      rest_day_schedules: Table<
        {
          id: string;
          user_id: string;
          weekdays: number[];
          effective_from: string;
          created_at: string;
        },
        {
          id?: string;
          user_id?: string;
          weekdays?: number[];
          effective_from?: string;
          created_at?: string;
        },
        {
          user_id?: string;
          weekdays?: number[];
          effective_from?: string;
        }
      >;
      posts: Table<
        {
          id: string;
          user_id: string;
          kind: PostKind;
          lift_log_id: string | null;
          body_log_id: string | null;
          checkin_id: string | null;
          caption: string | null;
          text: string | null;
          photo_path: string | null;
          visibility: Visibility;
          created_at: string;
        },
        {
          id?: string;
          user_id?: string;
          kind: PostKind;
          lift_log_id?: string | null;
          body_log_id?: string | null;
          checkin_id?: string | null;
          caption?: string | null;
          text?: string | null;
          photo_path?: string | null;
          visibility?: Visibility;
          created_at?: string;
        },
        {
          kind?: PostKind;
          lift_log_id?: string | null;
          body_log_id?: string | null;
          checkin_id?: string | null;
          caption?: string | null;
          text?: string | null;
          photo_path?: string | null;
          visibility?: Visibility;
        }
      >;
      comments: Table<
        { id: string; post_id: string; author_id: string; tag: CommentTag; body: string; created_at: string },
        {
          id?: string;
          post_id: string;
          author_id?: string;
          tag: CommentTag;
          body: string;
          created_at?: string;
        },
        { tag?: CommentTag; body?: string }
      >;
      ai_runs: Table<
        {
          id: string;
          user_id: string | null;
          feature: string;
          provider: string;
          model: string;
          prompt: string;
          input: Json;
          output: string | null;
          status: "ok" | "error" | "fallback";
          error: string | null;
          latency_ms: number | null;
          input_tokens: number | null;
          output_tokens: number | null;
          created_at: string;
        },
        {
          id?: string;
          user_id?: string | null;
          feature: string;
          provider: string;
          model: string;
          prompt: string;
          input?: Json;
          output?: string | null;
          status: "ok" | "error" | "fallback";
          error?: string | null;
          latency_ms?: number | null;
          input_tokens?: number | null;
          output_tokens?: number | null;
          created_at?: string;
        },
        {
          feature?: string;
          provider?: string;
          model?: string;
          prompt?: string;
          input?: Json;
          output?: string | null;
          status?: "ok" | "error" | "fallback";
          error?: string | null;
          latency_ms?: number | null;
          input_tokens?: number | null;
          output_tokens?: number | null;
        }
      >;
      weekly_cards: Table<
        {
          id: string;
          user_id: string;
          period_start: string;
          period_end: string;
          bullets: Json;
          ai_run_id: string | null;
          is_fallback: boolean;
          acknowledged_at: string | null;
          created_at: string;
          category: LogCategory;
        },
        {
          id?: string;
          user_id: string;
          period_start: string;
          period_end: string;
          bullets: Json;
          ai_run_id?: string | null;
          is_fallback?: boolean;
          acknowledged_at?: string | null;
          created_at?: string;
          category?: LogCategory;
        },
        { acknowledged_at?: string | null; category?: LogCategory }
      >;
      wellness_checks: Table<
        {
          id: string;
          user_id: string;
          checked_on: string;
          feeling: WellnessFeeling;
          nothing_hurts: boolean;
          areas: Json;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          user_id?: string;
          checked_on?: string;
          feeling: WellnessFeeling;
          nothing_hurts: boolean;
          areas: Json;
          created_at?: string;
          updated_at?: string;
        },
        {
          checked_on?: string;
          feeling?: WellnessFeeling;
          nothing_hurts?: boolean;
          areas?: Json;
          updated_at?: string;
        }
      >;
    };
    Views: Record<string, never>;
    Functions: {
      is_accepted_follower: { Args: { viewer: string; owner: string }; Returns: boolean };
      are_friends: { Args: { a: string; b: string }; Returns: boolean };
      can_view_post: { Args: { p_post_id: string }; Returns: boolean };
      can_view_checkin: { Args: { p_checkin_id: string }; Returns: boolean };
      can_view_progress: { Args: { p_owner: string }; Returns: boolean };
      get_checkin_dates: {
        Args: { p_user_id: string; p_start: string; p_end: string; p_include_rest: boolean };
        Returns: Array<{ checkin_date: string; state: "done" | "rest" }>;
      };
      get_checkin_streak: {
        Args: { p_user_id?: string };
        Returns: Array<{ streak: number; frozen_days: number; today_state: "done" | "open" }>;
      };
      get_streak_week: {
        Args: { p_user_id?: string };
        Returns: Array<{
          day: string;
          state: "done" | "rest" | "open" | "miss" | "future";
        }>;
      };
      get_feed: {
        Args: { p_before?: string; p_limit?: number; p_post_id?: string };
        Returns: Array<{
          post_id: string;
          kind: PostKind;
          caption: string | null;
          text: string | null;
          photo_path: string | null;
          visibility: Visibility;
          created_at: string;
          author_id: string;
          username: string;
          display_name: string;
          is_me: boolean;
          kg_hidden: boolean;
          category: LogCategory | null;
          exercise_name: string | null;
          sets: number | null;
          reps: number | null;
          weight_kg: number | null;
          e1rm_kg: number | null;
          duration_minutes: number | null;
          distance_km: number | null;
          progress_pct: number | null;
          bodyweight_kg: number | null;
          bodyweight_change_pct: number | null;
          checkin_photo_path: string | null;
          checkin_date: string | null;
          comment_count: number;
        }>;
      };
      get_today_checkins: {
        Args: Record<never, never>;
        Returns: Array<{
          checkin_id: string;
          checkin_date: string;
          photo_path: string;
          visibility: Visibility;
          author_id: string;
          username: string;
          display_name: string;
          avatar_url: string | null;
          is_me: boolean;
        }>;
      };
      get_my_checkin_streak: {
        Args: Record<never, never>;
        Returns: number;
      };
      get_profile_summary: {
        Args: { p_username: string };
        Returns: Array<{
          id: string;
          username: string;
          display_name: string;
          bio: string;
          is_me: boolean;
          my_follow_status: FollowStatus | null;
          their_follow_status: FollowStatus | null;
          followers_count: number;
          following_count: number;
          can_view_progress: boolean;
          kg_hidden: boolean;
          goal_type: GoalType | null;
          goal_text: string | null;
          target_date: string | null;
          checked_in_today: boolean | null;
        }>;
      };
      get_progress_series: {
        Args: { p_user_id: string };
        Returns: Array<{
          series: string;
          exercise_id: number | null;
          exercise_name: string | null;
          day: string;
          value: number;
          unit: string;
        }>;
      };
      get_pr_comparison: {
        Args: Record<never, never>;
        Returns: Array<{
          exercise_id: number;
          exercise_name: string;
          user_id: string;
          username: string;
          display_name: string;
          is_me: boolean;
          kg_hidden: boolean;
          best_e1rm_kg: number | null;
          bw_ratio: number | null;
          progress_pct: number | null;
        }>;
      };
      reorder_plan_item: {
        Args: { p_item_id: string; p_direction: number };
        Returns: undefined;
      };
    };
    Enums: {
      visibility: Visibility;
      follow_status: FollowStatus;
      comment_tag: CommentTag;
      post_kind: PostKind;
      goal_type: GoalType;
    };
    CompositeTypes: Record<string, never>;
  };
};
