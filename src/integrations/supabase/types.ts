export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      admin_action_logs: {
        Row: {
          action: string
          admin_email: string
          created_at: string
          detail: NonNullable<Json>
          id: string
          reservation_number: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          admin_email: string
          created_at?: string
          detail?: NonNullable<Json>
          id?: string
          reservation_number?: string | null
        }
        Update: {
          action?: string
          admin_email?: string
          created_at?: string
          detail?: NonNullable<Json>
          id?: string
          reservation_number?: string | null
        }
        Relationships: []
      }
      admin_users: {
        Row: {
          created_at: string
          email: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          user_id?: string | null
        }
        Relationships: []
      }
      club_workspaces: {
        Row: {
          group_id: string
          payload: NonNullable<Json>
          revision: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          group_id: string
          payload: NonNullable<Json>
          revision: number
          updated_at?: string
        }
        Update: {
          group_id?: string
          payload?: NonNullable<Json>
          revision?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_workspaces_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: true
            referencedRelation: "travel_group_counts"
            referencedColumns: ["group_id"]
          },
          {
            foreignKeyName: "club_workspaces_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: true
            referencedRelation: "travel_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      funnel_events: {
        Row: {
          created_at: string
          id: string
          reservation_number: string | null
          session_id: string
          step: string
          tour_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reservation_number?: string | null
          session_id: string
          step: string
          tour_id: string
        }
        Update: {
          created_at?: string
          id?: string
          reservation_number?: string | null
          session_id?: string
          step?: string
          tour_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "funnel_events_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: false
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_settings: {
        Row: {
          account_holder: string
          account_number: string
          bank_name: string
          id: boolean
          mode: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_holder?: string
          account_number?: string
          bank_name?: string
          id?: boolean
          mode?: string
          updated_at?: string
        }
        Update: {
          account_holder?: string
          account_number?: string
          bank_name?: string
          id?: boolean
          mode?: string
          updated_at?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          approved_at: string | null
          cancelled_at: string | null
          created_at: string
          id: string
          method: string
          order_id: string
          payment_key: string
          reservation_id: string
          reservation_number: string
          status: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          approved_at?: string | null
          cancelled_at?: string | null
          created_at?: string
          id?: string
          method?: string
          order_id: string
          payment_key: string
          reservation_id: string
          reservation_number: string
          status?: string
        }
        Update: {
          amount?: number
          approved_at?: string | null
          cancelled_at?: string | null
          created_at?: string
          id?: string
          method?: string
          order_id?: string
          payment_key?: string
          reservation_id?: string
          reservation_number?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_links: {
        Row: {
          code: string
          created_at: string
          customer_name: string
          id: string
          phone: string
          reservation_number: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          customer_name?: string
          id?: string
          phone: string
          reservation_number?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          customer_name?: string
          id?: string
          phone?: string
          reservation_number?: string | null
        }
        Relationships: []
      }
      referrals: {
        Row: {
          created_at: string
          id: string
          invitee_name: string
          invitee_phone: string
          invitee_reservation_number: string
          referrer_code: string
          referrer_phone: string
          referrer_reservation_number: string | null
          rewarded_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          invitee_name?: string
          invitee_phone: string
          invitee_reservation_number: string
          referrer_code: string
          referrer_phone: string
          referrer_reservation_number?: string | null
          rewarded_at?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          invitee_name?: string
          invitee_phone?: string
          invitee_reservation_number?: string
          referrer_code?: string
          referrer_phone?: string
          referrer_reservation_number?: string | null
          rewarded_at?: string | null
        }
        Relationships: []
      }
      reservation_seats: {
        Row: {
          created_at: string
          id: string
          reservation_id: string
          seat_no: number
          surcharge: number
          tour_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reservation_id: string
          seat_no: number
          surcharge?: number
          tour_id: string
        }
        Update: {
          created_at?: string
          id?: string
          reservation_id?: string
          seat_no?: number
          surcharge?: number
          tour_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reservation_seats_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "reservations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservation_seats_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: false
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
      reservations: {
        Row: {
          admin_memo: string
          age_group: string
          boarding_point: string
          cancel_reason: string
          cancelled_at: string | null
          checked_in_at: string | null
          child_count: number
          child_discount: number
          created_at: string
          customer_name: string
          deposit_reported_at: string | null
          depositor_name: string
          discount_amount: number
          discount_code: string
          gender: string
          headcount: number
          hold_expires_at: string | null
          id: string
          marketing_consent: boolean
          marketing_consent_at: string | null
          note: string
          paid_at: string | null
          payment_key: string | null
          payment_method: string
          payment_status: string
          phone: string
          policy_agreed_at: string | null
          privacy_agreed_at: string | null
          refund_amount: number
          refund_rate: number
          refund_transfer: string | null
          refund_transferred_at: string | null
          reservation_number: string
          seat_surcharge: number
          status: Database["public"]["Enums"]["reservation_status"]
          total_price: number
          tour_id: string
          traveler_name: string | null
          traveler_phone: string | null
        }
        ComputedFields: never
        Insert: {
          admin_memo?: string
          age_group?: string
          boarding_point: string
          cancel_reason?: string
          cancelled_at?: string | null
          checked_in_at?: string | null
          child_count?: number
          child_discount?: number
          created_at?: string
          customer_name: string
          deposit_reported_at?: string | null
          depositor_name?: string
          discount_amount?: number
          discount_code?: string
          gender?: string
          headcount: number
          hold_expires_at?: string | null
          id?: string
          marketing_consent?: boolean
          marketing_consent_at?: string | null
          note?: string
          paid_at?: string | null
          payment_key?: string | null
          payment_method?: string
          payment_status?: string
          phone: string
          policy_agreed_at?: string | null
          privacy_agreed_at?: string | null
          refund_amount?: number
          refund_rate?: number
          refund_transfer?: string | null
          refund_transferred_at?: string | null
          reservation_number: string
          seat_surcharge?: number
          status?: Database["public"]["Enums"]["reservation_status"]
          total_price?: number
          tour_id: string
          traveler_name?: string | null
          traveler_phone?: string | null
        }
        Update: {
          admin_memo?: string
          age_group?: string
          boarding_point?: string
          cancel_reason?: string
          cancelled_at?: string | null
          checked_in_at?: string | null
          child_count?: number
          child_discount?: number
          created_at?: string
          customer_name?: string
          deposit_reported_at?: string | null
          depositor_name?: string
          discount_amount?: number
          discount_code?: string
          gender?: string
          headcount?: number
          hold_expires_at?: string | null
          id?: string
          marketing_consent?: boolean
          marketing_consent_at?: string | null
          note?: string
          paid_at?: string | null
          payment_key?: string | null
          payment_method?: string
          payment_status?: string
          phone?: string
          policy_agreed_at?: string | null
          privacy_agreed_at?: string | null
          refund_amount?: number
          refund_rate?: number
          refund_transfer?: string | null
          refund_transferred_at?: string | null
          reservation_number?: string
          seat_surcharge?: number
          status?: Database["public"]["Enums"]["reservation_status"]
          total_price?: number
          tour_id?: string
          traveler_name?: string | null
          traveler_phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reservations_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: false
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
      reward_codes: {
        Row: {
          code: string
          customer_name: string
          discount_percent: number
          discount_won: number
          expires_at: string
          id: string
          issued_at: string
          kind: string
          owner_reservation_number: string | null
          phone: string
          source_reservation_number: string
          source_tour_id: string
          used_at: string | null
          used_reservation_number: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          customer_name?: string
          discount_percent?: number
          discount_won?: number
          expires_at: string
          id?: string
          issued_at?: string
          kind?: string
          owner_reservation_number?: string | null
          phone: string
          source_reservation_number: string
          source_tour_id: string
          used_at?: string | null
          used_reservation_number?: string | null
        }
        Update: {
          code?: string
          customer_name?: string
          discount_percent?: number
          discount_won?: number
          expires_at?: string
          id?: string
          issued_at?: string
          kind?: string
          owner_reservation_number?: string | null
          phone?: string
          source_reservation_number?: string
          source_tour_id?: string
          used_at?: string | null
          used_reservation_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reward_codes_source_tour_id_fkey"
            columns: ["source_tour_id"]
            isOneToOne: false
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
      site_settings: {
        Row: {
          key: string
          updated_at: string
          updated_by: string
          value: string
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string
          value?: string
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string
          value?: string
        }
        Relationships: []
      }
      tour_boarding_points: {
        Row: {
          address: string
          created_at: string
          depart_time: string
          find_tip: string
          id: string
          photo_url: string
          place: string
          sort_order: number
          tour_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          created_at?: string
          depart_time?: string
          find_tip?: string
          id?: string
          photo_url?: string
          place: string
          sort_order?: number
          tour_id: string
        }
        Update: {
          address?: string
          created_at?: string
          depart_time?: string
          find_tip?: string
          id?: string
          photo_url?: string
          place?: string
          sort_order?: number
          tour_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tour_boarding_points_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: false
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
      tour_chat_links: {
        Row: {
          tour_id: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          tour_id: string
          updated_at?: string
          url: string
        }
        Update: {
          tour_id?: string
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "tour_chat_links_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: true
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
      tour_guide_links: {
        Row: {
          created_at: string
          token: string
          tour_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          token: string
          tour_id: string
        }
        Update: {
          created_at?: string
          token?: string
          tour_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tour_guide_links_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: true
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
      tour_reviews: {
        Row: {
          content: string
          created_at: string
          id: string
          is_hidden: boolean
          rating: number
          reservation_id: string
          reviewer_name: string
          tour_id: string
        }
        ComputedFields: never
        Insert: {
          content?: string
          created_at?: string
          id?: string
          is_hidden?: boolean
          rating: number
          reservation_id: string
          reviewer_name?: string
          tour_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_hidden?: boolean
          rating?: number
          reservation_id?: string
          reviewer_name?: string
          tour_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tour_reviews_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: true
            referencedRelation: "reservations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tour_reviews_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: false
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
      tour_stops: {
        Row: {
          created_at: string
          description: string
          end_time: string
          id: string
          place: string
          sort_order: number
          start_time: string
          tags: string[]
          tour_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          end_time?: string
          id?: string
          place: string
          sort_order?: number
          start_time?: string
          tags?: string[]
          tour_id: string
        }
        Update: {
          created_at?: string
          description?: string
          end_time?: string
          id?: string
          place?: string
          sort_order?: number
          start_time?: string
          tags?: string[]
          tour_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tour_stops_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: false
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
      tours: {
        Row: {
          child_price: number | null
          course_description: string
          cover_image: string
          created_at: string
          depart_date: string
          dismissal_place: string
          dismissal_time: string
          excluded: string[]
          gallery: string[]
          id: string
          included: string[]
          is_social: boolean
          is_special: boolean
          itinerary: NonNullable<Json>
          list_price: number
          meeting_place: string
          meeting_points: string[]
          meeting_time: string
          min_departure_count: number
          open_chat_url: string
          price: number
          region: string
          remaining_seats: number
          seat_discount_rear: number
          seat_layout: string
          seat_surcharge_front: number
          seat_surcharge_single: number
          special_ends_at: string | null
          special_limit_count: number | null
          status: Database["public"]["Enums"]["tour_status"]
          summary: string
          theme: string
          title: string
          total_seats: number
          walking_distance: string
          walking_level: string
          walking_note: string
        }
        ComputedFields: never
        Insert: {
          child_price?: number | null
          course_description?: string
          cover_image?: string
          created_at?: string
          depart_date: string
          dismissal_place?: string
          dismissal_time?: string
          excluded?: string[]
          gallery?: string[]
          id?: string
          included?: string[]
          is_social?: boolean
          is_special?: boolean
          itinerary?: NonNullable<Json>
          list_price?: number
          meeting_place: string
          meeting_points?: string[]
          meeting_time?: string
          min_departure_count?: number
          open_chat_url?: string
          price: number
          region: string
          remaining_seats: number
          seat_discount_rear?: number
          seat_layout?: string
          seat_surcharge_front?: number
          seat_surcharge_single?: number
          special_ends_at?: string | null
          special_limit_count?: number | null
          status?: Database["public"]["Enums"]["tour_status"]
          summary?: string
          theme: string
          title: string
          total_seats: number
          walking_distance?: string
          walking_level?: string
          walking_note?: string
        }
        Update: {
          child_price?: number | null
          course_description?: string
          cover_image?: string
          created_at?: string
          depart_date?: string
          dismissal_place?: string
          dismissal_time?: string
          excluded?: string[]
          gallery?: string[]
          id?: string
          included?: string[]
          is_social?: boolean
          is_special?: boolean
          itinerary?: NonNullable<Json>
          list_price?: number
          meeting_place?: string
          meeting_points?: string[]
          meeting_time?: string
          min_departure_count?: number
          open_chat_url?: string
          price?: number
          region?: string
          remaining_seats?: number
          seat_discount_rear?: number
          seat_layout?: string
          seat_surcharge_front?: number
          seat_surcharge_single?: number
          special_ends_at?: string | null
          special_limit_count?: number | null
          status?: Database["public"]["Enums"]["tour_status"]
          summary?: string
          theme?: string
          title?: string
          total_seats?: number
          walking_distance?: string
          walking_level?: string
          walking_note?: string
        }
        Relationships: []
      }
      travel_bookings: {
        Row: {
          campaign_id: string
          group_id: string | null
          next_city: string | null
          reservation_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          group_id?: string | null
          next_city?: string | null
          reservation_id: string
          user_id: string
        }
        Update: {
          campaign_id?: string
          group_id?: string | null
          next_city?: string | null
          reservation_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "travel_bookings_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "travel_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_bookings_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "travel_group_counts"
            referencedColumns: ["campaign_id"]
          },
          {
            foreignKeyName: "travel_bookings_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "travel_performance"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_bookings_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "travel_group_counts"
            referencedColumns: ["group_id"]
          },
          {
            foreignKeyName: "travel_bookings_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "travel_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_bookings_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: true
            referencedRelation: "reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      travel_campaigns: {
        Row: {
          announcement: string
          approved_at: string | null
          approved_by: string | null
          bus: number
          created_at: string
          fee_bps: number
          first_day: string
          id: string
          marketing: number
          overhead: number
          per_seat: number
          preparation: number
          price: number
          second_day: string
          title: string
          tour_id: string | null
        }
        ComputedFields: never
        Insert: {
          announcement?: string
          approved_at?: string | null
          approved_by?: string | null
          bus?: number
          created_at?: string
          fee_bps?: number
          first_day: string
          id?: string
          marketing?: number
          overhead?: number
          per_seat?: number
          preparation?: number
          price: number
          second_day: string
          title: string
          tour_id?: string | null
        }
        Update: {
          announcement?: string
          approved_at?: string | null
          approved_by?: string | null
          bus?: number
          created_at?: string
          fee_bps?: number
          first_day?: string
          id?: string
          marketing?: number
          overhead?: number
          per_seat?: number
          preparation?: number
          price?: number
          second_day?: string
          title?: string
          tour_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "travel_campaigns_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: true
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
      travel_checkpoints: {
        Row: {
          checked_at: string
          leg: string
          reservation_id: string
        }
        ComputedFields: never
        Insert: {
          checked_at?: string
          leg: string
          reservation_id: string
        }
        Update: {
          checked_at?: string
          leg?: string
          reservation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "travel_checkpoints_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      travel_expenses: {
        Row: {
          amount: number
          campaign_id: string
          created_at: string
          group_id: string
          id: string
          label: string
          participants: number
        }
        ComputedFields: never
        Insert: {
          amount: number
          campaign_id: string
          created_at?: string
          group_id: string
          id?: string
          label: string
          participants: number
        }
        Update: {
          amount?: number
          campaign_id?: string
          created_at?: string
          group_id?: string
          id?: string
          label?: string
          participants?: number
        }
        Relationships: [
          {
            foreignKeyName: "travel_expenses_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "travel_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_expenses_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "travel_group_counts"
            referencedColumns: ["campaign_id"]
          },
          {
            foreignKeyName: "travel_expenses_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "travel_performance"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_expenses_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "travel_group_counts"
            referencedColumns: ["group_id"]
          },
          {
            foreignKeyName: "travel_expenses_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "travel_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      travel_groups: {
        Row: {
          channel: string
          created_at: string
          id: string
          invite: string
          monthly: number
          name: string
          owner_id: string
          party_size: number
          preference: string
        }
        ComputedFields: never
        Insert: {
          channel: string
          created_at?: string
          id?: string
          invite?: string
          monthly: number
          name: string
          owner_id: string
          party_size: number
          preference?: string
        }
        Update: {
          channel?: string
          created_at?: string
          id?: string
          invite?: string
          monthly?: number
          name?: string
          owner_id?: string
          party_size?: number
          preference?: string
        }
        Relationships: []
      }
      travel_members: {
        Row: {
          approved: boolean
          club_key: string
          group_id: string
          nickname: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approved?: boolean
          club_key?: string
          group_id: string
          nickname: string
          user_id: string
        }
        Update: {
          approved?: boolean
          club_key?: string
          group_id?: string
          nickname?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "travel_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "travel_group_counts"
            referencedColumns: ["group_id"]
          },
          {
            foreignKeyName: "travel_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "travel_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      travel_offline: {
        Row: {
          a: number
          b: number
          both_days: number
          campaign_id: string
          channel: string
          code: string
        }
        ComputedFields: never
        Insert: {
          a: number
          b: number
          both_days: number
          campaign_id: string
          channel: string
          code: string
        }
        Update: {
          a?: number
          b?: number
          both_days?: number
          campaign_id?: string
          channel?: string
          code?: string
        }
        Relationships: [
          {
            foreignKeyName: "travel_offline_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "travel_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_offline_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "travel_group_counts"
            referencedColumns: ["campaign_id"]
          },
          {
            foreignKeyName: "travel_offline_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "travel_performance"
            referencedColumns: ["id"]
          },
        ]
      }
      travel_plans: {
        Row: {
          campaign_id: string
          group_id: string
          held: number
          hold_allowed: boolean
          hold_until: string | null
          installments: number
          notice: string
          prepared: number
          remind_at: string | null
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          group_id: string
          held?: number
          hold_allowed?: boolean
          hold_until?: string | null
          installments?: number
          notice?: string
          prepared?: number
          remind_at?: string | null
        }
        Update: {
          campaign_id?: string
          group_id?: string
          held?: number
          hold_allowed?: boolean
          hold_until?: string | null
          installments?: number
          notice?: string
          prepared?: number
          remind_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "travel_plans_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "travel_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_plans_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "travel_group_counts"
            referencedColumns: ["campaign_id"]
          },
          {
            foreignKeyName: "travel_plans_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "travel_performance"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_plans_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "travel_group_counts"
            referencedColumns: ["group_id"]
          },
          {
            foreignKeyName: "travel_plans_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "travel_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      travel_posts: {
        Row: {
          body: string
          campaign_id: string
          group_id: string
          id: string
          sent_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          campaign_id: string
          group_id: string
          id?: string
          sent_at?: string
          user_id: string
        }
        Update: {
          body?: string
          campaign_id?: string
          group_id?: string
          id?: string
          sent_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "travel_posts_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "travel_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_posts_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "travel_group_counts"
            referencedColumns: ["campaign_id"]
          },
          {
            foreignKeyName: "travel_posts_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "travel_performance"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_posts_group_id_user_id_fkey"
            columns: ["group_id", "user_id"]
            isOneToOne: false
            referencedRelation: "travel_members"
            referencedColumns: ["group_id", "user_id"]
          },
        ]
      }
      travel_refunds: {
        Row: {
          amount: number
          rate: number
          reason: string
          requested_at: string
          reservation_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          rate: number
          reason: string
          requested_at?: string
          reservation_id: string
        }
        Update: {
          amount?: number
          rate?: number
          reason?: string
          requested_at?: string
          reservation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "travel_refunds_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: true
            referencedRelation: "reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      travel_votes: {
        Row: {
          campaign_id: string
          days: number
          group_id: string
          pickup: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          days: number
          group_id: string
          pickup?: string
          user_id: string
        }
        Update: {
          campaign_id?: string
          days?: number
          group_id?: string
          pickup?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "travel_votes_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "travel_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_votes_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "travel_group_counts"
            referencedColumns: ["campaign_id"]
          },
          {
            foreignKeyName: "travel_votes_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "travel_performance"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_votes_group_id_user_id_fkey"
            columns: ["group_id", "user_id"]
            isOneToOne: false
            referencedRelation: "travel_members"
            referencedColumns: ["group_id", "user_id"]
          },
        ]
      }
      waitlist_notifications: {
        Row: {
          created_at: string
          id: string
          name: string
          phone: string
          tour_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name?: string
          phone: string
          tour_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          phone?: string
          tour_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "waitlist_notifications_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: false
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      travel_booking_state: {
        Row: {
          boarding_point: string | null
          campaign_id: string | null
          group_id: string | null
          hold_expires_at: string | null
          next_city: string | null
          reservation_id: string | null
          reservation_number: string | null
          stamped: boolean | null
          state: string | null
          total_price: number | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "travel_bookings_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "travel_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_bookings_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "travel_group_counts"
            referencedColumns: ["campaign_id"]
          },
          {
            foreignKeyName: "travel_bookings_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "travel_performance"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_bookings_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "travel_group_counts"
            referencedColumns: ["group_id"]
          },
          {
            foreignKeyName: "travel_bookings_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "travel_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "travel_bookings_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: true
            referencedRelation: "reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      travel_group_counts: {
        Row: {
          a: number | null
          allowed: boolean | null
          b: number | null
          both_days: number | null
          bupyeong: number | null
          campaign_id: string | null
          channel: string | null
          gapyeong: number | null
          gongju: number | null
          group_id: string | null
          held: number | null
          hold_until: string | null
          members: number | null
          name: string | null
          paid: number | null
          pending: number | null
          refunding: number | null
          responses: number | null
          songnae: number | null
          stamps: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      travel_performance: {
        Row: {
          available: number | null
          balance: number | null
          boarded: number | null
          depart_date: string | null
          held: number | null
          id: string | null
          min_departure_count: number | null
          paid: number | null
          pending: number | null
          refunding: number | null
          revenue: number | null
          status: Database["public"]["Enums"]["tour_status"] | null
          tour_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "travel_campaigns_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: true
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      admin_cancel_reservation: {
        Args: {
          p_admin_email: string
          p_reason: string
          p_refund_amount: number
          p_refund_rate: number
          p_reservation_number: string
        }
        Returns: {
          admin_memo: string
          age_group: string
          boarding_point: string
          cancel_reason: string
          cancelled_at: string | null
          checked_in_at: string | null
          child_count: number
          child_discount: number
          created_at: string
          customer_name: string
          deposit_reported_at: string | null
          depositor_name: string
          discount_amount: number
          discount_code: string
          gender: string
          headcount: number
          hold_expires_at: string | null
          id: string
          marketing_consent: boolean
          marketing_consent_at: string | null
          note: string
          paid_at: string | null
          payment_key: string | null
          payment_method: string
          payment_status: string
          phone: string
          policy_agreed_at: string | null
          privacy_agreed_at: string | null
          refund_amount: number
          refund_rate: number
          refund_transfer: string | null
          refund_transferred_at: string | null
          reservation_number: string
          seat_surcharge: number
          status: Database["public"]["Enums"]["reservation_status"]
          total_price: number
          tour_id: string
          traveler_name: string | null
          traveler_phone: string | null
        }
        SetofOptions: {
          from: "*"
          to: "reservations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_confirm_bank_deposit: {
        Args: { p_admin_email: string; p_reservation_number: string }
        Returns: {
          admin_memo: string
          age_group: string
          boarding_point: string
          cancel_reason: string
          cancelled_at: string | null
          checked_in_at: string | null
          child_count: number
          child_discount: number
          created_at: string
          customer_name: string
          deposit_reported_at: string | null
          depositor_name: string
          discount_amount: number
          discount_code: string
          gender: string
          headcount: number
          hold_expires_at: string | null
          id: string
          marketing_consent: boolean
          marketing_consent_at: string | null
          note: string
          paid_at: string | null
          payment_key: string | null
          payment_method: string
          payment_status: string
          phone: string
          policy_agreed_at: string | null
          privacy_agreed_at: string | null
          refund_amount: number
          refund_rate: number
          refund_transfer: string | null
          refund_transferred_at: string | null
          reservation_number: string
          seat_surcharge: number
          status: Database["public"]["Enums"]["reservation_status"]
          total_price: number
          tour_id: string
          traveler_name: string | null
          traveler_phone: string | null
        }
        SetofOptions: {
          from: "*"
          to: "reservations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_move_seat: {
        Args: { p_from: number; p_reservation_id: string; p_to: number }
        Returns: undefined
      }
      admin_save_tour_content: {
        Args: {
          p_dismissal_place: string
          p_dismissal_time: string
          p_excluded: string[]
          p_gallery: string[]
          p_included: string[]
          p_region: string
          p_stops: Json
          p_summary: string
          p_theme: string
          p_title: string
        }
        Returns: number
      }
      admin_set_child_price: {
        Args: { p_child_price: number; p_tour_id: string }
        Returns: {
          child_price: number | null
          course_description: string
          cover_image: string
          created_at: string
          depart_date: string
          dismissal_place: string
          dismissal_time: string
          excluded: string[]
          gallery: string[]
          id: string
          included: string[]
          is_social: boolean
          is_special: boolean
          itinerary: NonNullable<Json>
          list_price: number
          meeting_place: string
          meeting_points: string[]
          meeting_time: string
          min_departure_count: number
          open_chat_url: string
          price: number
          region: string
          remaining_seats: number
          seat_discount_rear: number
          seat_layout: string
          seat_surcharge_front: number
          seat_surcharge_single: number
          special_ends_at: string | null
          special_limit_count: number | null
          status: Database["public"]["Enums"]["tour_status"]
          summary: string
          theme: string
          title: string
          total_seats: number
          walking_distance: string
          walking_level: string
          walking_note: string
        }
        SetofOptions: {
          from: "*"
          to: "tours"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_set_seat_layout:
        | {
            Args: {
              p_front: number
              p_layout: string
              p_single: number
              p_tour_id: string
            }
            Returns: {
              child_price: number | null
              course_description: string
              cover_image: string
              created_at: string
              depart_date: string
              dismissal_place: string
              dismissal_time: string
              excluded: string[]
              gallery: string[]
              id: string
              included: string[]
              is_social: boolean
              is_special: boolean
              itinerary: NonNullable<Json>
              list_price: number
              meeting_place: string
              meeting_points: string[]
              meeting_time: string
              min_departure_count: number
              open_chat_url: string
              price: number
              region: string
              remaining_seats: number
              seat_discount_rear: number
              seat_layout: string
              seat_surcharge_front: number
              seat_surcharge_single: number
              special_ends_at: string | null
              special_limit_count: number | null
              status: Database["public"]["Enums"]["tour_status"]
              summary: string
              theme: string
              title: string
              total_seats: number
              walking_distance: string
              walking_level: string
              walking_note: string
            }
            SetofOptions: {
              from: "*"
              to: "tours"
              isOneToOne: true
              isSetofReturn: false
            }
          }
        | {
            Args: {
              p_front: number
              p_layout: string
              p_rear: number
              p_single: number
              p_tour_id: string
            }
            Returns: {
              child_price: number | null
              course_description: string
              cover_image: string
              created_at: string
              depart_date: string
              dismissal_place: string
              dismissal_time: string
              excluded: string[]
              gallery: string[]
              id: string
              included: string[]
              is_social: boolean
              is_special: boolean
              itinerary: NonNullable<Json>
              list_price: number
              meeting_place: string
              meeting_points: string[]
              meeting_time: string
              min_departure_count: number
              open_chat_url: string
              price: number
              region: string
              remaining_seats: number
              seat_discount_rear: number
              seat_layout: string
              seat_surcharge_front: number
              seat_surcharge_single: number
              special_ends_at: string | null
              special_limit_count: number | null
              status: Database["public"]["Enums"]["tour_status"]
              summary: string
              theme: string
              title: string
              total_seats: number
              walking_distance: string
              walking_level: string
              walking_note: string
            }
            SetofOptions: {
              from: "*"
              to: "tours"
              isOneToOne: true
              isSetofReturn: false
            }
          }
      admin_update_tour: {
        Args: {
          p_depart_date: string
          p_min_departure_count: number
          p_price: number
          p_status: Database["public"]["Enums"]["tour_status"]
          p_title: string
          p_total_seats: number
          p_tour_id: string
        }
        Returns: {
          child_price: number | null
          course_description: string
          cover_image: string
          created_at: string
          depart_date: string
          dismissal_place: string
          dismissal_time: string
          excluded: string[]
          gallery: string[]
          id: string
          included: string[]
          is_social: boolean
          is_special: boolean
          itinerary: NonNullable<Json>
          list_price: number
          meeting_place: string
          meeting_points: string[]
          meeting_time: string
          min_departure_count: number
          open_chat_url: string
          price: number
          region: string
          remaining_seats: number
          seat_discount_rear: number
          seat_layout: string
          seat_surcharge_front: number
          seat_surcharge_single: number
          special_ends_at: string | null
          special_limit_count: number | null
          status: Database["public"]["Enums"]["tour_status"]
          summary: string
          theme: string
          title: string
          total_seats: number
          walking_distance: string
          walking_level: string
          walking_note: string
        }
        SetofOptions: {
          from: "*"
          to: "tours"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      apply_reward_code: {
        Args: { p_code: string; p_reservation_number: string }
        Returns: {
          admin_memo: string
          age_group: string
          boarding_point: string
          cancel_reason: string
          cancelled_at: string | null
          checked_in_at: string | null
          child_count: number
          child_discount: number
          created_at: string
          customer_name: string
          deposit_reported_at: string | null
          depositor_name: string
          discount_amount: number
          discount_code: string
          gender: string
          headcount: number
          hold_expires_at: string | null
          id: string
          marketing_consent: boolean
          marketing_consent_at: string | null
          note: string
          paid_at: string | null
          payment_key: string | null
          payment_method: string
          payment_status: string
          phone: string
          policy_agreed_at: string | null
          privacy_agreed_at: string | null
          refund_amount: number
          refund_rate: number
          refund_transfer: string | null
          refund_transferred_at: string | null
          reservation_number: string
          seat_surcharge: number
          status: Database["public"]["Enums"]["reservation_status"]
          total_price: number
          tour_id: string
          traveler_name: string | null
          traveler_phone: string | null
        }
        SetofOptions: {
          from: "*"
          to: "reservations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      bank_deposit_deadline: { Args: { p_depart: string }; Returns: string }
      cancel_bank_reservation: {
        Args: {
          p_expected_paid: boolean
          p_phone: string
          p_reason: string
          p_refund_amount: number
          p_refund_rate: number
          p_reservation_number: string
        }
        Returns: {
          admin_memo: string
          age_group: string
          boarding_point: string
          cancel_reason: string
          cancelled_at: string | null
          checked_in_at: string | null
          child_count: number
          child_discount: number
          created_at: string
          customer_name: string
          deposit_reported_at: string | null
          depositor_name: string
          discount_amount: number
          discount_code: string
          gender: string
          headcount: number
          hold_expires_at: string | null
          id: string
          marketing_consent: boolean
          marketing_consent_at: string | null
          note: string
          paid_at: string | null
          payment_key: string | null
          payment_method: string
          payment_status: string
          phone: string
          policy_agreed_at: string | null
          privacy_agreed_at: string | null
          refund_amount: number
          refund_rate: number
          refund_transfer: string | null
          refund_transferred_at: string | null
          reservation_number: string
          seat_surcharge: number
          status: Database["public"]["Enums"]["reservation_status"]
          total_price: number
          tour_id: string
          traveler_name: string | null
          traveler_phone: string | null
        }
        SetofOptions: {
          from: "*"
          to: "reservations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      cancel_reservation: {
        Args: { p_phone: string; p_reservation_number: string }
        Returns: {
          admin_memo: string
          age_group: string
          boarding_point: string
          cancel_reason: string
          cancelled_at: string | null
          checked_in_at: string | null
          child_count: number
          child_discount: number
          created_at: string
          customer_name: string
          deposit_reported_at: string | null
          depositor_name: string
          discount_amount: number
          discount_code: string
          gender: string
          headcount: number
          hold_expires_at: string | null
          id: string
          marketing_consent: boolean
          marketing_consent_at: string | null
          note: string
          paid_at: string | null
          payment_key: string | null
          payment_method: string
          payment_status: string
          phone: string
          policy_agreed_at: string | null
          privacy_agreed_at: string | null
          refund_amount: number
          refund_rate: number
          refund_transfer: string | null
          refund_transferred_at: string | null
          reservation_number: string
          seat_surcharge: number
          status: Database["public"]["Enums"]["reservation_status"]
          total_price: number
          tour_id: string
          traveler_name: string | null
          traveler_phone: string | null
        }
        SetofOptions: {
          from: "*"
          to: "reservations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      cancel_reservation_with_refund: {
        Args: {
          p_phone: string
          p_reason: string
          p_refund_amount: number
          p_refund_rate: number
          p_reservation_number: string
        }
        Returns: {
          admin_memo: string
          age_group: string
          boarding_point: string
          cancel_reason: string
          cancelled_at: string | null
          checked_in_at: string | null
          child_count: number
          child_discount: number
          created_at: string
          customer_name: string
          deposit_reported_at: string | null
          depositor_name: string
          discount_amount: number
          discount_code: string
          gender: string
          headcount: number
          hold_expires_at: string | null
          id: string
          marketing_consent: boolean
          marketing_consent_at: string | null
          note: string
          paid_at: string | null
          payment_key: string | null
          payment_method: string
          payment_status: string
          phone: string
          policy_agreed_at: string | null
          privacy_agreed_at: string | null
          refund_amount: number
          refund_rate: number
          refund_transfer: string | null
          refund_transferred_at: string | null
          reservation_number: string
          seat_surcharge: number
          status: Database["public"]["Enums"]["reservation_status"]
          total_price: number
          tour_id: string
          traveler_name: string | null
          traveler_phone: string | null
        }
        SetofOptions: {
          from: "*"
          to: "reservations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      club_commit: {
        Args: {
          p_actor: string
          p_group: string
          p_payload: Json
          p_revision: number
          p_settings: Json
        }
        Returns: number
      }
      club_read: { Args: { p_actor: string; p_group: string }; Returns: Json }
      complete_bank_refund: {
        Args: { p_admin: string; p_reservation_number: string }
        Returns: undefined
      }
      confirm_bank_deposit: {
        Args: {
          p_admin: string
          p_amount: number
          p_reservation_number: string
        }
        Returns: undefined
      }
      create_reservation: {
        Args: {
          p_boarding_point: string
          p_headcount: number
          p_name: string
          p_note: string
          p_phone: string
          p_tour_id: string
        }
        Returns: {
          admin_memo: string
          age_group: string
          boarding_point: string
          cancel_reason: string
          cancelled_at: string | null
          checked_in_at: string | null
          child_count: number
          child_discount: number
          created_at: string
          customer_name: string
          deposit_reported_at: string | null
          depositor_name: string
          discount_amount: number
          discount_code: string
          gender: string
          headcount: number
          hold_expires_at: string | null
          id: string
          marketing_consent: boolean
          marketing_consent_at: string | null
          note: string
          paid_at: string | null
          payment_key: string | null
          payment_method: string
          payment_status: string
          phone: string
          policy_agreed_at: string | null
          privacy_agreed_at: string | null
          refund_amount: number
          refund_rate: number
          refund_transfer: string | null
          refund_transferred_at: string | null
          reservation_number: string
          seat_surcharge: number
          status: Database["public"]["Enums"]["reservation_status"]
          total_price: number
          tour_id: string
          traveler_name: string | null
          traveler_phone: string | null
        }
        SetofOptions: {
          from: "*"
          to: "reservations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_reservation_full: {
        Args: {
          p_age_group: string
          p_boarding_point: string
          p_child_count: number
          p_gender: string
          p_headcount: number
          p_marketing_consent: boolean
          p_name: string
          p_note: string
          p_phone: string
          p_seats: number[]
          p_tour_id: string
        }
        Returns: {
          admin_memo: string
          age_group: string
          boarding_point: string
          cancel_reason: string
          cancelled_at: string | null
          checked_in_at: string | null
          child_count: number
          child_discount: number
          created_at: string
          customer_name: string
          deposit_reported_at: string | null
          depositor_name: string
          discount_amount: number
          discount_code: string
          gender: string
          headcount: number
          hold_expires_at: string | null
          id: string
          marketing_consent: boolean
          marketing_consent_at: string | null
          note: string
          paid_at: string | null
          payment_key: string | null
          payment_method: string
          payment_status: string
          phone: string
          policy_agreed_at: string | null
          privacy_agreed_at: string | null
          refund_amount: number
          refund_rate: number
          refund_transfer: string | null
          refund_transferred_at: string | null
          reservation_number: string
          seat_surcharge: number
          status: Database["public"]["Enums"]["reservation_status"]
          total_price: number
          tour_id: string
          traveler_name: string | null
          traveler_phone: string | null
        }
        SetofOptions: {
          from: "*"
          to: "reservations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_reservation_with_children: {
        Args: {
          p_boarding_point: string
          p_child_count: number
          p_headcount: number
          p_marketing_consent: boolean
          p_name: string
          p_note: string
          p_phone: string
          p_seats: number[]
          p_tour_id: string
        }
        Returns: {
          admin_memo: string
          age_group: string
          boarding_point: string
          cancel_reason: string
          cancelled_at: string | null
          checked_in_at: string | null
          child_count: number
          child_discount: number
          created_at: string
          customer_name: string
          deposit_reported_at: string | null
          depositor_name: string
          discount_amount: number
          discount_code: string
          gender: string
          headcount: number
          hold_expires_at: string | null
          id: string
          marketing_consent: boolean
          marketing_consent_at: string | null
          note: string
          paid_at: string | null
          payment_key: string | null
          payment_method: string
          payment_status: string
          phone: string
          policy_agreed_at: string | null
          privacy_agreed_at: string | null
          refund_amount: number
          refund_rate: number
          refund_transfer: string | null
          refund_transferred_at: string | null
          reservation_number: string
          seat_surcharge: number
          status: Database["public"]["Enums"]["reservation_status"]
          total_price: number
          tour_id: string
          traveler_name: string | null
          traveler_phone: string | null
        }
        SetofOptions: {
          from: "*"
          to: "reservations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_reservation_with_consents: {
        Args: {
          p_age_group: string
          p_boarding_point: string
          p_child_count: number
          p_gender: string
          p_headcount: number
          p_marketing_consent: boolean
          p_name: string
          p_note: string
          p_phone: string
          p_privacy_agreed: boolean
          p_seats: number[]
          p_terms_agreed: boolean
          p_tour_id: string
        }
        Returns: {
          admin_memo: string
          age_group: string
          boarding_point: string
          cancel_reason: string
          cancelled_at: string | null
          checked_in_at: string | null
          child_count: number
          child_discount: number
          created_at: string
          customer_name: string
          deposit_reported_at: string | null
          depositor_name: string
          discount_amount: number
          discount_code: string
          gender: string
          headcount: number
          hold_expires_at: string | null
          id: string
          marketing_consent: boolean
          marketing_consent_at: string | null
          note: string
          paid_at: string | null
          payment_key: string | null
          payment_method: string
          payment_status: string
          phone: string
          policy_agreed_at: string | null
          privacy_agreed_at: string | null
          refund_amount: number
          refund_rate: number
          refund_transfer: string | null
          refund_transferred_at: string | null
          reservation_number: string
          seat_surcharge: number
          status: Database["public"]["Enums"]["reservation_status"]
          total_price: number
          tour_id: string
          traveler_name: string | null
          traveler_phone: string | null
        }
        SetofOptions: {
          from: "*"
          to: "reservations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_reservation_with_demographics: {
        Args: {
          p_age_group: string
          p_boarding_point: string
          p_gender: string
          p_headcount: number
          p_marketing_consent: boolean
          p_name: string
          p_note: string
          p_phone: string
          p_seats: number[]
          p_tour_id: string
        }
        Returns: {
          admin_memo: string
          age_group: string
          boarding_point: string
          cancel_reason: string
          cancelled_at: string | null
          checked_in_at: string | null
          child_count: number
          child_discount: number
          created_at: string
          customer_name: string
          deposit_reported_at: string | null
          depositor_name: string
          discount_amount: number
          discount_code: string
          gender: string
          headcount: number
          hold_expires_at: string | null
          id: string
          marketing_consent: boolean
          marketing_consent_at: string | null
          note: string
          paid_at: string | null
          payment_key: string | null
          payment_method: string
          payment_status: string
          phone: string
          policy_agreed_at: string | null
          privacy_agreed_at: string | null
          refund_amount: number
          refund_rate: number
          refund_transfer: string | null
          refund_transferred_at: string | null
          reservation_number: string
          seat_surcharge: number
          status: Database["public"]["Enums"]["reservation_status"]
          total_price: number
          tour_id: string
          traveler_name: string | null
          traveler_phone: string | null
        }
        SetofOptions: {
          from: "*"
          to: "reservations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_reservation_with_marketing: {
        Args: {
          p_boarding_point: string
          p_headcount: number
          p_marketing_consent?: boolean
          p_name: string
          p_note: string
          p_phone: string
          p_tour_id: string
        }
        Returns: {
          admin_memo: string
          age_group: string
          boarding_point: string
          cancel_reason: string
          cancelled_at: string | null
          checked_in_at: string | null
          child_count: number
          child_discount: number
          created_at: string
          customer_name: string
          deposit_reported_at: string | null
          depositor_name: string
          discount_amount: number
          discount_code: string
          gender: string
          headcount: number
          hold_expires_at: string | null
          id: string
          marketing_consent: boolean
          marketing_consent_at: string | null
          note: string
          paid_at: string | null
          payment_key: string | null
          payment_method: string
          payment_status: string
          phone: string
          policy_agreed_at: string | null
          privacy_agreed_at: string | null
          refund_amount: number
          refund_rate: number
          refund_transfer: string | null
          refund_transferred_at: string | null
          reservation_number: string
          seat_surcharge: number
          status: Database["public"]["Enums"]["reservation_status"]
          total_price: number
          tour_id: string
          traveler_name: string | null
          traveler_phone: string | null
        }
        SetofOptions: {
          from: "*"
          to: "reservations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_reservation_with_seats: {
        Args: {
          p_boarding_point: string
          p_headcount: number
          p_marketing_consent: boolean
          p_name: string
          p_note: string
          p_phone: string
          p_seats: number[]
          p_tour_id: string
        }
        Returns: {
          admin_memo: string
          age_group: string
          boarding_point: string
          cancel_reason: string
          cancelled_at: string | null
          checked_in_at: string | null
          child_count: number
          child_discount: number
          created_at: string
          customer_name: string
          deposit_reported_at: string | null
          depositor_name: string
          discount_amount: number
          discount_code: string
          gender: string
          headcount: number
          hold_expires_at: string | null
          id: string
          marketing_consent: boolean
          marketing_consent_at: string | null
          note: string
          paid_at: string | null
          payment_key: string | null
          payment_method: string
          payment_status: string
          phone: string
          policy_agreed_at: string | null
          privacy_agreed_at: string | null
          refund_amount: number
          refund_rate: number
          refund_transfer: string | null
          refund_transferred_at: string | null
          reservation_number: string
          seat_surcharge: number
          status: Database["public"]["Enums"]["reservation_status"]
          total_price: number
          tour_id: string
          traveler_name: string | null
          traveler_phone: string | null
        }
        SetofOptions: {
          from: "*"
          to: "reservations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_travel_booking: {
        Args: { p_group: string; p_input: Json; p_tour: string; p_user: string }
        Returns: {
          admin_memo: string
          age_group: string
          boarding_point: string
          cancel_reason: string
          cancelled_at: string | null
          checked_in_at: string | null
          child_count: number
          child_discount: number
          created_at: string
          customer_name: string
          deposit_reported_at: string | null
          depositor_name: string
          discount_amount: number
          discount_code: string
          gender: string
          headcount: number
          hold_expires_at: string | null
          id: string
          marketing_consent: boolean
          marketing_consent_at: string | null
          note: string
          paid_at: string | null
          payment_key: string | null
          payment_method: string
          payment_status: string
          phone: string
          policy_agreed_at: string | null
          privacy_agreed_at: string | null
          refund_amount: number
          refund_rate: number
          refund_transfer: string | null
          refund_transferred_at: string | null
          reservation_number: string
          seat_surcharge: number
          status: Database["public"]["Enums"]["reservation_status"]
          total_price: number
          tour_id: string
          traveler_name: string | null
          traveler_phone: string | null
        }
        SetofOptions: {
          from: "*"
          to: "reservations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      expire_unpaid_reservations: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      finish_past_tours: { Args: Record<PropertyKey, never>; Returns: number }
      generate_referral_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      generate_reservation_number: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      generate_reward_code: { Args: { p_prefix: string }; Returns: string }
      get_or_create_referral_code: {
        Args: { p_name: string; p_phone: string }
        Returns: string
      }
      get_or_create_referral_code_for_reservation: {
        Args: { p_reservation_number: string }
        Returns: string
      }
      issue_invite_rewards: {
        Args: { p_amount: number; p_valid_days: number }
        Returns: number
      }
      issue_reward_codes: {
        Args: { p_percent: number; p_valid_days: number }
        Returns: number
      }
      mark_reservation_paid: {
        Args: {
          p_amount: number
          p_approved_at: string
          p_method: string
          p_order_id: string
          p_payment_key: string
          p_reservation_number: string
        }
        Returns: {
          admin_memo: string
          age_group: string
          boarding_point: string
          cancel_reason: string
          cancelled_at: string | null
          checked_in_at: string | null
          child_count: number
          child_discount: number
          created_at: string
          customer_name: string
          deposit_reported_at: string | null
          depositor_name: string
          discount_amount: number
          discount_code: string
          gender: string
          headcount: number
          hold_expires_at: string | null
          id: string
          marketing_consent: boolean
          marketing_consent_at: string | null
          note: string
          paid_at: string | null
          payment_key: string | null
          payment_method: string
          payment_status: string
          phone: string
          policy_agreed_at: string | null
          privacy_agreed_at: string | null
          refund_amount: number
          refund_rate: number
          refund_transfer: string | null
          refund_transferred_at: string | null
          reservation_number: string
          seat_surcharge: number
          status: Database["public"]["Enums"]["reservation_status"]
          total_price: number
          tour_id: string
          traveler_name: string | null
          traveler_phone: string | null
        }
        SetofOptions: {
          from: "*"
          to: "reservations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      mark_reservation_refunded: {
        Args: { p_reservation_number: string }
        Returns: {
          admin_memo: string
          age_group: string
          boarding_point: string
          cancel_reason: string
          cancelled_at: string | null
          checked_in_at: string | null
          child_count: number
          child_discount: number
          created_at: string
          customer_name: string
          deposit_reported_at: string | null
          depositor_name: string
          discount_amount: number
          discount_code: string
          gender: string
          headcount: number
          hold_expires_at: string | null
          id: string
          marketing_consent: boolean
          marketing_consent_at: string | null
          note: string
          paid_at: string | null
          payment_key: string | null
          payment_method: string
          payment_status: string
          phone: string
          policy_agreed_at: string | null
          privacy_agreed_at: string | null
          refund_amount: number
          refund_rate: number
          refund_transfer: string | null
          refund_transferred_at: string | null
          reservation_number: string
          seat_surcharge: number
          status: Database["public"]["Enums"]["reservation_status"]
          total_price: number
          tour_id: string
          traveler_name: string | null
          traveler_phone: string | null
        }
        SetofOptions: {
          from: "*"
          to: "reservations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      normalize_phone: { Args: { p_phone: string }; Returns: string }
      payment_hold_until: { Args: { p_depart_date: string }; Returns: string }
      record_referral: {
        Args: { p_code: string; p_reservation_number: string }
        Returns: undefined
      }
      redeem_reward_code: {
        Args: { p_reservation_number: string }
        Returns: undefined
      }
      release_reward_code: {
        Args: { p_reservation_number: string }
        Returns: undefined
      }
      report_bank_deposit: {
        Args: { p_depositor: string; p_reservation_number: string }
        Returns: string
      }
      seat_surcharge_for: {
        Args: {
          p_seat: number
          p_tour: Omit<
            Database["public"]["Tables"]["tours"]["Row"],
            Database["public"]["Tables"]["tours"]["ComputedFields"]
          >
        }
        Returns: number
      }
      social_tour_stats: { Args: { p_tour_id: string }; Returns: Json }
      travel_admin_action: {
        Args: { p_admin: string; p_data: Json }
        Returns: string
      }
      travel_begin_refund: {
        Args: {
          p_amount: number
          p_id: string
          p_rate: number
          p_reason: string
        }
        Returns: boolean
      }
      travel_console: { Args: { p_campaign: string }; Returns: Json }
      travel_held: { Args: { p_tour: string }; Returns: number }
      travel_inventory: {
        Args: { p_tours: string[] }
        Returns: {
          approved: boolean
          available: number
          managed: boolean
          paid: number
          tour_id: string
        }[]
      }
      travel_invite_preview: {
        Args: { p_campaign: string; p_invite: string }
        Returns: Json
      }
      travel_member_action: {
        Args: { p_data: Json; p_user: string }
        Returns: string
      }
      travel_membership_action: {
        Args: { p_data: Json; p_user: string }
        Returns: string
      }
      travel_roll: {
        Args: {
          p_checked: boolean
          p_leg: string
          p_reservation: string
          p_tour: string
        }
        Returns: boolean
      }
      travel_roll_rows: { Args: { p_tour: string }; Returns: Json }
      travel_room: {
        Args: { p_campaign: string; p_group: string; p_user: string }
        Returns: Json
      }
    }
    Enums: {
      reservation_status: "pending" | "confirmed" | "cancelled"
      tour_status: "open" | "closed" | "finished" | "cancelled"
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
      reservation_status: ["pending", "confirmed", "cancelled"],
      tour_status: ["open", "closed", "finished", "cancelled"],
    },
  },
} as const
