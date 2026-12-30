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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      archive_suburbs_streets: {
        Row: {
          active_listings_count: number | null
          district: string | null
          geom: unknown
          id: string | null
          linz_id: number | null
          median_sale_price: number | null
          name: string | null
          population: number | null
          region: string | null
          region_slug: string | null
          slug: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          active_listings_count?: number | null
          district?: string | null
          geom?: unknown
          id?: string | null
          linz_id?: number | null
          median_sale_price?: number | null
          name?: string | null
          population?: number | null
          region?: string | null
          region_slug?: string | null
          slug?: string | null
          updated_at?: string | null
        }
        Update: {
          active_listings_count?: number | null
          district?: string | null
          geom?: unknown
          id?: string | null
          linz_id?: number | null
          median_sale_price?: number | null
          name?: string | null
          population?: number | null
          region?: string | null
          region_slug?: string | null
          slug?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: number
          metadata: Json | null
          target_id: string | null
          target_type: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: number
          metadata?: Json | null
          target_id?: string | null
          target_type?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: number
          metadata?: Json | null
          target_id?: string | null
          target_type?: string | null
        }
        Relationships: []
      }
      crm_email_optouts: {
        Row: {
          buyer_id: string
          created_at: string
          listing_id: string
          source: string
        }
        ComputedFields: never
        Insert: {
          buyer_id: string
          created_at?: string
          listing_id: string
          source?: string
        }
        Update: {
          buyer_id?: string
          created_at?: string
          listing_id?: string
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_email_optouts_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_email_optouts_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings_search"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_emails: {
        Row: {
          body: string
          buyer_id: string
          created_at: string
          id: string
          listing_id: string
          seller_id: string
          subject: string
          template: string
        }
        ComputedFields: never
        Insert: {
          body: string
          buyer_id: string
          created_at?: string
          id?: string
          listing_id: string
          seller_id: string
          subject: string
          template: string
        }
        Update: {
          body?: string
          buyer_id?: string
          created_at?: string
          id?: string
          listing_id?: string
          seller_id?: string
          subject?: string
          template?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_emails_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_emails_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings_search"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_lead_meta: {
        Row: {
          buyer_id: string
          listing_id: string
          notes: string | null
          seller_id: string
          stage_override: string | null
          temperature: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          buyer_id: string
          listing_id: string
          notes?: string | null
          seller_id: string
          stage_override?: string | null
          temperature?: string | null
          updated_at?: string
        }
        Update: {
          buyer_id?: string
          listing_id?: string
          notes?: string | null
          seller_id?: string
          stage_override?: string | null
          temperature?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_lead_meta_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_lead_meta_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings_search"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_tasks: {
        Row: {
          buyer_id: string
          created_at: string
          done_at: string | null
          due_on: string
          id: string
          listing_id: string
          reminded_on: string | null
          seller_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          buyer_id: string
          created_at?: string
          done_at?: string | null
          due_on: string
          id?: string
          listing_id: string
          reminded_on?: string | null
          seller_id: string
          title: string
        }
        Update: {
          buyer_id?: string
          created_at?: string
          done_at?: string | null
          due_on?: string
          id?: string
          listing_id?: string
          reminded_on?: string | null
          seller_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_tasks_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_tasks_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings_search"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_conversations: {
        Row: {
          buyer_id: string
          buyer_last_read_at: string | null
          buyer_notified_at: string | null
          created_at: string
          id: string
          last_message_at: string
          listing_id: string
          seller_id: string
          seller_last_read_at: string | null
          seller_notified_at: string | null
        }
        ComputedFields: never
        Insert: {
          buyer_id: string
          buyer_last_read_at?: string | null
          buyer_notified_at?: string | null
          created_at?: string
          id?: string
          last_message_at?: string
          listing_id: string
          seller_id: string
          seller_last_read_at?: string | null
          seller_notified_at?: string | null
        }
        Update: {
          buyer_id?: string
          buyer_last_read_at?: string | null
          buyer_notified_at?: string | null
          created_at?: string
          id?: string
          last_message_at?: string
          listing_id?: string
          seller_id?: string
          seller_last_read_at?: string | null
          seller_notified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "listing_conversations_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_conversations_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings_search"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_documents: {
        Row: {
          created_at: string
          doc_type: Database["public"]["Enums"]["document_type"]
          file_name: string
          file_path: string
          file_size: number | null
          id: string
          label: string | null
          listing_id: string
          mime_type: string | null
          updated_at: string
          uploaded_by: string | null
          visibility: Database["public"]["Enums"]["document_visibility"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          doc_type: Database["public"]["Enums"]["document_type"]
          file_name: string
          file_path: string
          file_size?: number | null
          id?: string
          label?: string | null
          listing_id: string
          mime_type?: string | null
          updated_at?: string
          uploaded_by?: string | null
          visibility?: Database["public"]["Enums"]["document_visibility"]
        }
        Update: {
          created_at?: string
          doc_type?: Database["public"]["Enums"]["document_type"]
          file_name?: string
          file_path?: string
          file_size?: number | null
          id?: string
          label?: string | null
          listing_id?: string
          mime_type?: string | null
          updated_at?: string
          uploaded_by?: string | null
          visibility?: Database["public"]["Enums"]["document_visibility"]
        }
        Relationships: [
          {
            foreignKeyName: "listing_documents_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_documents_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings_search"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_media: {
        Row: {
          bytes: number | null
          caption: string | null
          created_at: string
          height: number | null
          id: string
          is_cover: boolean
          listing_id: string
          public_url: string | null
          sort_order: number
          storage_path: string
          type: Database["public"]["Enums"]["media_type"]
          width: number | null
        }
        ComputedFields: never
        Insert: {
          bytes?: number | null
          caption?: string | null
          created_at?: string
          height?: number | null
          id?: string
          is_cover?: boolean
          listing_id: string
          public_url?: string | null
          sort_order?: number
          storage_path: string
          type?: Database["public"]["Enums"]["media_type"]
          width?: number | null
        }
        Update: {
          bytes?: number | null
          caption?: string | null
          created_at?: string
          height?: number | null
          id?: string
          is_cover?: boolean
          listing_id?: string
          public_url?: string | null
          sort_order?: number
          storage_path?: string
          type?: Database["public"]["Enums"]["media_type"]
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "listing_media_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_media_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings_search"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          id: string
          kind: string
          sender_id: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          conversation_id: string
          created_at?: string
          id?: string
          kind?: string
          sender_id?: string | null
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          id?: string
          kind?: string
          sender_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "listing_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "listing_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_open_homes: {
        Row: {
          calendly_event_uri: string | null
          cancelled_at: string | null
          created_at: string
          ends_at: string
          id: string
          kind: string
          listing_id: string
          max_attendees: number | null
          notes: string | null
          request_id: string | null
          slot_minutes: number
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          calendly_event_uri?: string | null
          cancelled_at?: string | null
          created_at?: string
          ends_at: string
          id?: string
          kind?: string
          listing_id: string
          max_attendees?: number | null
          notes?: string | null
          request_id?: string | null
          slot_minutes?: number
          starts_at: string
        }
        Update: {
          calendly_event_uri?: string | null
          cancelled_at?: string | null
          created_at?: string
          ends_at?: string
          id?: string
          kind?: string
          listing_id?: string
          max_attendees?: number | null
          notes?: string | null
          request_id?: string | null
          slot_minutes?: number
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_open_homes_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_open_homes_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings_search"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_open_homes_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "viewing_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_sales: {
        Row: {
          listing_id: string
          marked_by: string | null
          offer_id: string | null
          price: number | null
          sold_at: string
          source: string
          undone_at: string | null
        }
        ComputedFields: never
        Insert: {
          listing_id: string
          marked_by?: string | null
          offer_id?: string | null
          price?: number | null
          sold_at?: string
          source: string
          undone_at?: string | null
        }
        Update: {
          listing_id?: string
          marked_by?: string | null
          offer_id?: string | null
          price?: number | null
          sold_at?: string
          source?: string
          undone_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "listing_sales_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: true
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_sales_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: true
            referencedRelation: "listings_search"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_sales_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_views: {
        Row: {
          id: number
          ip_hash: string | null
          listing_id: string
          referer: string | null
          viewed_at: string
          viewer_id: string | null
        }
        ComputedFields: never
        Insert: {
          id?: number
          ip_hash?: string | null
          listing_id: string
          referer?: string | null
          viewed_at?: string
          viewer_id?: string | null
        }
        Update: {
          id?: number
          ip_hash?: string | null
          listing_id?: string
          referer?: string | null
          viewed_at?: string
          viewer_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "listing_views_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_views_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings_search"
            referencedColumns: ["id"]
          },
        ]
      }
      listings: {
        Row: {
          accepts_viewing_requests: boolean
          address_norm: string | null
          asking_price: number | null
          auckland_rate_assessment_id: string | null
          auto_renew: boolean
          bathrooms: number | null
          bedrooms: number | null
          beo_amount: number | null
          chattels: string[] | null
          created_at: string
          description: string | null
          disclosures: NonNullable<Json>
          display_address_masked: boolean
          dvr_record_id: string | null
          expires_at: string | null
          floor_area_sqm: number | null
          formatted_address: string | null
          geom: unknown
          headline: string | null
          id: string
          land_area_sqm: number | null
          member_id: string
          method_of_sale: Database["public"]["Enums"]["method_of_sale"] | null
          moderation_notes: string | null
          pack_tier: Database["public"]["Enums"]["pack_tier"]
          parking: number | null
          postcode: string | null
          price_text: string | null
          property_type: Database["public"]["Enums"]["property_type"] | null
          published_at: string | null
          ready_to_buy: boolean
          region: string | null
          rejected_reason: string | null
          search_rank_boost: number
          short_id: string
          slug: string | null
          status: Database["public"]["Enums"]["listing_status"]
          street_address: string | null
          suburb: string | null
          suburb_id: string | null
          tender_close_at: string | null
          updated_at: string
          valuation_confidence: number | null
          valuation_estimate: number | null
          valuation_high: number | null
          valuation_low: number | null
          year_built: number | null
        }
        ComputedFields: never
        Insert: {
          accepts_viewing_requests?: boolean
          address_norm?: string | null
          asking_price?: number | null
          auckland_rate_assessment_id?: string | null
          auto_renew?: boolean
          bathrooms?: number | null
          bedrooms?: number | null
          beo_amount?: number | null
          chattels?: string[] | null
          created_at?: string
          description?: string | null
          disclosures?: NonNullable<Json>
          display_address_masked?: boolean
          dvr_record_id?: string | null
          expires_at?: string | null
          floor_area_sqm?: number | null
          formatted_address?: string | null
          geom?: unknown
          headline?: string | null
          id?: string
          land_area_sqm?: number | null
          member_id: string
          method_of_sale?: Database["public"]["Enums"]["method_of_sale"] | null
          moderation_notes?: string | null
          pack_tier?: Database["public"]["Enums"]["pack_tier"]
          parking?: number | null
          postcode?: string | null
          price_text?: string | null
          property_type?: Database["public"]["Enums"]["property_type"] | null
          published_at?: string | null
          ready_to_buy?: boolean
          region?: string | null
          rejected_reason?: string | null
          search_rank_boost?: number
          short_id?: string
          slug?: string | null
          status?: Database["public"]["Enums"]["listing_status"]
          street_address?: string | null
          suburb?: string | null
          suburb_id?: string | null
          tender_close_at?: string | null
          updated_at?: string
          valuation_confidence?: number | null
          valuation_estimate?: number | null
          valuation_high?: number | null
          valuation_low?: number | null
          year_built?: number | null
        }
        Update: {
          accepts_viewing_requests?: boolean
          address_norm?: string | null
          asking_price?: number | null
          auckland_rate_assessment_id?: string | null
          auto_renew?: boolean
          bathrooms?: number | null
          bedrooms?: number | null
          beo_amount?: number | null
          chattels?: string[] | null
          created_at?: string
          description?: string | null
          disclosures?: NonNullable<Json>
          display_address_masked?: boolean
          dvr_record_id?: string | null
          expires_at?: string | null
          floor_area_sqm?: number | null
          formatted_address?: string | null
          geom?: unknown
          headline?: string | null
          id?: string
          land_area_sqm?: number | null
          member_id?: string
          method_of_sale?: Database["public"]["Enums"]["method_of_sale"] | null
          moderation_notes?: string | null
          pack_tier?: Database["public"]["Enums"]["pack_tier"]
          parking?: number | null
          postcode?: string | null
          price_text?: string | null
          property_type?: Database["public"]["Enums"]["property_type"] | null
          published_at?: string | null
          ready_to_buy?: boolean
          region?: string | null
          rejected_reason?: string | null
          search_rank_boost?: number
          short_id?: string
          slug?: string | null
          status?: Database["public"]["Enums"]["listing_status"]
          street_address?: string | null
          suburb?: string | null
          suburb_id?: string | null
          tender_close_at?: string | null
          updated_at?: string
          valuation_confidence?: number | null
          valuation_estimate?: number | null
          valuation_high?: number | null
          valuation_low?: number | null
          year_built?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "listings_region_fkey"
            columns: ["region"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["name"]
          },
          {
            foreignKeyName: "listings_suburb_id_fkey"
            columns: ["suburb_id"]
            isOneToOne: false
            referencedRelation: "suburbs"
            referencedColumns: ["id"]
          },
        ]
      }
      nz_address_property_map: {
        Row: {
          address_norm: string
          unit_of_property_id: string
        }
        ComputedFields: never
        Insert: {
          address_norm: string
          unit_of_property_id: string
        }
        Update: {
          address_norm?: string
          unit_of_property_id?: string
        }
        Relationships: []
      }
      nz_addresses: {
        Row: {
          address_id: string
          address_norm: string
          house_number: string | null
          postcode: string | null
          road_name: string | null
          road_type: string | null
          suburb_locality: string | null
          territorial_authority: string | null
          town_city: string | null
        }
        ComputedFields: never
        Insert: {
          address_id: string
          address_norm: string
          house_number?: string | null
          postcode?: string | null
          road_name?: string | null
          road_type?: string | null
          suburb_locality?: string | null
          territorial_authority?: string | null
          town_city?: string | null
        }
        Update: {
          address_id?: string
          address_norm?: string
          house_number?: string | null
          postcode?: string | null
          road_name?: string | null
          road_type?: string | null
          suburb_locality?: string | null
          territorial_authority?: string | null
          town_city?: string | null
        }
        Relationships: []
      }
      nz_akl_rate_assessment: {
        Row: {
          address_norm: string | null
          arealabel: string | null
          ct: string | null
          cv: number | null
          formatted_address: string | null
          gstflag: string | null
          improvement: string | null
          iv: number | null
          land_use_description: string | null
          latest_valuation_date: string | null
          legal: string | null
          lv: number | null
          objectid: number | null
          rate_account_key: string
          rateability: string | null
          rates_assessment_num: string | null
          valuation_date: string | null
          valuation_ref: string | null
        }
        ComputedFields: never
        Insert: {
          address_norm?: string | null
          arealabel?: string | null
          ct?: string | null
          cv?: number | null
          formatted_address?: string | null
          gstflag?: string | null
          improvement?: string | null
          iv?: number | null
          land_use_description?: string | null
          latest_valuation_date?: string | null
          legal?: string | null
          lv?: number | null
          objectid?: number | null
          rate_account_key: string
          rateability?: string | null
          rates_assessment_num?: string | null
          valuation_date?: string | null
          valuation_ref?: string | null
        }
        Update: {
          address_norm?: string | null
          arealabel?: string | null
          ct?: string | null
          cv?: number | null
          formatted_address?: string | null
          gstflag?: string | null
          improvement?: string | null
          iv?: number | null
          land_use_description?: string | null
          latest_valuation_date?: string | null
          legal?: string | null
          lv?: number | null
          objectid?: number | null
          rate_account_key?: string
          rateability?: string | null
          rates_assessment_num?: string | null
          valuation_date?: string | null
          valuation_ref?: string | null
        }
        Relationships: []
      }
      nz_dvr_114085: {
        Row: {
          actual_property_use: string | null
          building_total_floor_area: number | null
          capital_value: number | null
          current_effective_valuation_date: string | null
          district_ta_code: number | null
          improvements_value: number | null
          land_area: number | null
          land_value: number | null
          legal_description: string | null
          mass_total_living_area: number | null
          no_of_bedrooms: number | null
          off_street_parking: number | null
          property_category: string | null
          situation_name: string | null
          unit_of_property_id: string
          zoning: string | null
        }
        ComputedFields: never
        Insert: {
          actual_property_use?: string | null
          building_total_floor_area?: number | null
          capital_value?: number | null
          current_effective_valuation_date?: string | null
          district_ta_code?: number | null
          improvements_value?: number | null
          land_area?: number | null
          land_value?: number | null
          legal_description?: string | null
          mass_total_living_area?: number | null
          no_of_bedrooms?: number | null
          off_street_parking?: number | null
          property_category?: string | null
          situation_name?: string | null
          unit_of_property_id: string
          zoning?: string | null
        }
        Update: {
          actual_property_use?: string | null
          building_total_floor_area?: number | null
          capital_value?: number | null
          current_effective_valuation_date?: string | null
          district_ta_code?: number | null
          improvements_value?: number | null
          land_area?: number | null
          land_value?: number | null
          legal_description?: string | null
          mass_total_living_area?: number | null
          no_of_bedrooms?: number | null
          off_street_parking?: number | null
          property_category?: string | null
          situation_name?: string | null
          unit_of_property_id?: string
          zoning?: string | null
        }
        Relationships: []
      }
      nz_property_boundaries: {
        Row: {
          source_id: string
          territorial_authority: string | null
          unit_of_property_id: string | null
        }
        ComputedFields: never
        Insert: {
          source_id: string
          territorial_authority?: string | null
          unit_of_property_id?: string | null
        }
        Update: {
          source_id?: string
          territorial_authority?: string | null
          unit_of_property_id?: string | null
        }
        Relationships: []
      }
      nz_ta_regions: {
        Row: {
          region: string
          region_slug: string
          ta_ascii: string
        }
        ComputedFields: never
        Insert: {
          region: string
          region_slug: string
          ta_ascii: string
        }
        Update: {
          region?: string
          region_slug?: string
          ta_ascii?: string
        }
        Relationships: []
      }
      offers: {
        Row: {
          amount: number
          building_report_condition: boolean | null
          buyer_id: string
          conditions: string[] | null
          counter_of: string | null
          created_at: string
          expires_at: string | null
          fell_through_at: string | null
          fell_through_reason: string | null
          finance_condition: boolean | null
          id: string
          lim_condition: boolean | null
          listing_id: string
          notes: string | null
          proposed_by: string
          settlement_date: string | null
          status: Database["public"]["Enums"]["offer_status"]
          unconditional_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          building_report_condition?: boolean | null
          buyer_id: string
          conditions?: string[] | null
          counter_of?: string | null
          created_at?: string
          expires_at?: string | null
          fell_through_at?: string | null
          fell_through_reason?: string | null
          finance_condition?: boolean | null
          id?: string
          lim_condition?: boolean | null
          listing_id: string
          notes?: string | null
          proposed_by?: string
          settlement_date?: string | null
          status?: Database["public"]["Enums"]["offer_status"]
          unconditional_at?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          building_report_condition?: boolean | null
          buyer_id?: string
          conditions?: string[] | null
          counter_of?: string | null
          created_at?: string
          expires_at?: string | null
          fell_through_at?: string | null
          fell_through_reason?: string | null
          finance_condition?: boolean | null
          id?: string
          lim_condition?: boolean | null
          listing_id?: string
          notes?: string | null
          proposed_by?: string
          settlement_date?: string | null
          status?: Database["public"]["Enums"]["offer_status"]
          unconditional_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "offers_counter_of_fkey"
            columns: ["counter_of"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offers_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offers_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings_search"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          address_line1: string | null
          address_line2: string | null
          city: string | null
          country: string | null
          created_at: string | null
          date_of_birth: string | null
          email: string | null
          full_name: string | null
          id: string
          is_admin: boolean | null
          onboarding_status: string | null
          phone: string | null
          role: string
          submitted_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address_line1?: string | null
          address_line2?: string | null
          city?: string | null
          country?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          is_admin?: boolean | null
          onboarding_status?: string | null
          phone?: string | null
          role?: string
          submitted_at?: string | null
          updated_at?: string
        }
        Update: {
          address_line1?: string | null
          address_line2?: string | null
          city?: string | null
          country?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          is_admin?: boolean | null
          onboarding_status?: string | null
          phone?: string | null
          role?: string
          submitted_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      rate_limits: {
        Row: {
          bucket: string
          hits: number
          subject: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          bucket: string
          hits?: number
          subject: string
          window_start: string
        }
        Update: {
          bucket?: string
          hits?: number
          subject?: string
          window_start?: string
        }
        Relationships: []
      }
      regions: {
        Row: {
          is_active: boolean
          name: string
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
        }
        Update: {
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          details: string | null
          id: string
          reason: string
          reporter_id: string
          status: string
          target_id: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string | null
          id?: string
          reason: string
          reporter_id: string
          status?: string
          target_id: string
          target_type: string
        }
        Update: {
          created_at?: string
          details?: string | null
          id?: string
          reason?: string
          reporter_id?: string
          status?: string
          target_id?: string
          target_type?: string
        }
        Relationships: []
      }
      saved_listings: {
        Row: {
          created_at: string
          id: string
          listing_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          listing_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          listing_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_listings_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "saved_listings_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings_search"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_searches: {
        Row: {
          alert_frequency: string
          created_at: string
          filters: NonNullable<Json>
          id: string
          last_run_at: string | null
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alert_frequency?: string
          created_at?: string
          filters?: NonNullable<Json>
          id?: string
          last_run_at?: string | null
          name: string
          user_id: string
        }
        Update: {
          alert_frequency?: string
          created_at?: string
          filters?: NonNullable<Json>
          id?: string
          last_run_at?: string | null
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      school_zones: {
        Row: {
          decile: number | null
          geom: unknown
          id: string
          school_name: string
          school_type: string | null
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          decile?: number | null
          geom?: unknown
          id?: string
          school_name: string
          school_type?: string | null
          slug: string
          updated_at?: string
        }
        Update: {
          decile?: number | null
          geom?: unknown
          id?: string
          school_name?: string
          school_type?: string | null
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      site_daily_counts: {
        Row: {
          day: string
          metric: string
          n: number
        }
        ComputedFields: never
        Insert: {
          day: string
          metric: string
          n?: number
        }
        Update: {
          day?: string
          metric?: string
          n?: number
        }
        Relationships: []
      }
      spatial_ref_sys: {
        Row: {
          auth_name: string | null
          auth_srid: number | null
          proj4text: string | null
          srid: number
          srtext: string | null
        }
        ComputedFields: never
        Insert: {
          auth_name?: string | null
          auth_srid?: number | null
          proj4text?: string | null
          srid: number
          srtext?: string | null
        }
        Update: {
          auth_name?: string | null
          auth_srid?: number | null
          proj4text?: string | null
          srid?: number
          srtext?: string | null
        }
        Relationships: []
      }
      suburbs: {
        Row: {
          active_listings_count: number | null
          district: string | null
          geom: unknown
          id: string
          linz_id: number | null
          median_sale_price: number | null
          name: string
          population: number | null
          region: string
          region_slug: string | null
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active_listings_count?: number | null
          district?: string | null
          geom?: unknown
          id?: string
          linz_id?: number | null
          median_sale_price?: number | null
          name: string
          population?: number | null
          region: string
          region_slug?: string | null
          slug: string
          updated_at?: string
        }
        Update: {
          active_listings_count?: number | null
          district?: string | null
          geom?: unknown
          id?: string
          linz_id?: number | null
          median_sale_price?: number | null
          name?: string
          population?: number | null
          region?: string
          region_slug?: string | null
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "suburbs_region_fkey"
            columns: ["region"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["name"]
          },
        ]
      }
      trap_records: {
        Row: {
          cloned_from: string | null
          created_at: string
          id: number
          situation_name: string
          source_table: string
          unit_of_property_id: string
        }
        ComputedFields: never
        Insert: {
          cloned_from?: string | null
          created_at?: string
          id?: number
          situation_name: string
          source_table: string
          unit_of_property_id: string
        }
        Update: {
          cloned_from?: string | null
          created_at?: string
          id?: number
          situation_name?: string
          source_table?: string
          unit_of_property_id?: string
        }
        Relationships: []
      }
      verifications: {
        Row: {
          address_doc_meta: Json | null
          address_proof_path: string | null
          created_at: string
          decided_at: string | null
          documents_deleted_at: string | null
          id: string
          id_doc_meta: Json | null
          id_doc_path: string | null
          id_doc_type: string | null
          notes: string | null
          selfie_meta: Json | null
          selfie_path: string | null
          status: Database["public"]["Enums"]["verification_status"]
          submitted_at: string | null
          updated_at: string
          user_id: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          address_doc_meta?: Json | null
          address_proof_path?: string | null
          created_at?: string
          decided_at?: string | null
          documents_deleted_at?: string | null
          id?: string
          id_doc_meta?: Json | null
          id_doc_path?: string | null
          id_doc_type?: string | null
          notes?: string | null
          selfie_meta?: Json | null
          selfie_path?: string | null
          status?: Database["public"]["Enums"]["verification_status"]
          submitted_at?: string | null
          updated_at?: string
          user_id: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          address_doc_meta?: Json | null
          address_proof_path?: string | null
          created_at?: string
          decided_at?: string | null
          documents_deleted_at?: string | null
          id?: string
          id_doc_meta?: Json | null
          id_doc_path?: string | null
          id_doc_type?: string | null
          notes?: string | null
          selfie_meta?: Json | null
          selfie_path?: string | null
          status?: Database["public"]["Enums"]["verification_status"]
          submitted_at?: string | null
          updated_at?: string
          user_id?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: []
      }
      viewing_requests: {
        Row: {
          buyer_id: string
          buyer_name: string
          buyer_phone: string
          created_at: string
          date_from: string
          date_to: string
          days: number[]
          decline_reason: string | null
          id: string
          listing_id: string
          note: string | null
          proposed_ends_at: string | null
          proposed_starts_at: string | null
          status: string
          time_from: string
          time_to: string
          updated_at: string
          viewing_id: string | null
        }
        ComputedFields: never
        Insert: {
          buyer_id: string
          buyer_name: string
          buyer_phone: string
          created_at?: string
          date_from: string
          date_to: string
          days: number[]
          decline_reason?: string | null
          id?: string
          listing_id: string
          note?: string | null
          proposed_ends_at?: string | null
          proposed_starts_at?: string | null
          status?: string
          time_from: string
          time_to: string
          updated_at?: string
          viewing_id?: string | null
        }
        Update: {
          buyer_id?: string
          buyer_name?: string
          buyer_phone?: string
          created_at?: string
          date_from?: string
          date_to?: string
          days?: number[]
          decline_reason?: string | null
          id?: string
          listing_id?: string
          note?: string | null
          proposed_ends_at?: string | null
          proposed_starts_at?: string | null
          status?: string
          time_from?: string
          time_to?: string
          updated_at?: string
          viewing_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "viewing_requests_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "viewing_requests_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings_search"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "viewing_requests_viewing_id_fkey"
            columns: ["viewing_id"]
            isOneToOne: false
            referencedRelation: "viewings"
            referencedColumns: ["id"]
          },
        ]
      }
      viewings: {
        Row: {
          attended: boolean | null
          buyer_id: string
          buyer_name: string | null
          buyer_phone: string | null
          calendly_invitee_uri: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          created_at: string
          id: string
          listing_id: string
          open_home_id: string | null
          slot_ends_at: string | null
          slot_starts_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          attended?: boolean | null
          buyer_id: string
          buyer_name?: string | null
          buyer_phone?: string | null
          calendly_invitee_uri?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          created_at?: string
          id?: string
          listing_id: string
          open_home_id?: string | null
          slot_ends_at?: string | null
          slot_starts_at?: string | null
          status?: string
        }
        Update: {
          attended?: boolean | null
          buyer_id?: string
          buyer_name?: string | null
          buyer_phone?: string | null
          calendly_invitee_uri?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          created_at?: string
          id?: string
          listing_id?: string
          open_home_id?: string | null
          slot_ends_at?: string | null
          slot_starts_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "viewings_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "viewings_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings_search"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "viewings_open_home_id_fkey"
            columns: ["open_home_id"]
            isOneToOne: false
            referencedRelation: "listing_open_homes"
            referencedColumns: ["id"]
          },
        ]
      }
      waitlist: {
        Row: {
          created_at: string
          email: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
        }
        Relationships: []
      }
    }
    Views: {
      geography_columns: {
        Row: {
          coord_dimension: number | null
          f_geography_column: unknown
          f_table_catalog: unknown
          f_table_name: unknown
          f_table_schema: unknown
          srid: number | null
          type: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      geometry_columns: {
        Row: {
          coord_dimension: number | null
          f_geometry_column: unknown
          f_table_catalog: string | null
          f_table_name: unknown
          f_table_schema: unknown
          srid: number | null
          type: string | null
        }
        ComputedFields: never
        Insert: {
          coord_dimension?: number | null
          f_geometry_column?: unknown
          f_table_catalog?: string | null
          f_table_name?: unknown
          f_table_schema?: unknown
          srid?: number | null
          type?: string | null
        }
        Update: {
          coord_dimension?: number | null
          f_geometry_column?: unknown
          f_table_catalog?: string | null
          f_table_name?: unknown
          f_table_schema?: unknown
          srid?: number | null
          type?: string | null
        }
        Relationships: []
      }
      listings_search: {
        Row: {
          asking_price: number | null
          bathrooms: number | null
          bedrooms: number | null
          floor_area_sqm: number | null
          formatted_address: string | null
          geom: unknown
          id: string | null
          land_area_sqm: number | null
          method_of_sale: Database["public"]["Enums"]["method_of_sale"] | null
          pack_tier: Database["public"]["Enums"]["pack_tier"] | null
          parking: number | null
          postcode: string | null
          price_text: string | null
          property_type: Database["public"]["Enums"]["property_type"] | null
          published_at: string | null
          ready_to_buy: boolean | null
          region: string | null
          search_doc: unknown
          search_rank_boost: number | null
          short_id: string | null
          slug: string | null
          status: Database["public"]["Enums"]["listing_status"] | null
          street_address: string | null
          suburb: string | null
          valuation_estimate: number | null
          year_built: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "listings_region_fkey"
            columns: ["region"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["name"]
          },
        ]
      }
    }
    Functions: {
      _crm_is_lead: {
        Args: { p_buyer: string; p_listing: string }
        Returns: boolean
      }
      _postgis_deprecate: {
        Args: { newname: string; oldname: string; version: string }
        Returns: undefined
      }
      _postgis_index_extent: {
        Args: { col: string; tbl: unknown }
        Returns: unknown
      }
      _postgis_pgsql_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      _postgis_scripts_pgsql_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      _postgis_selectivity: {
        Args: { att_name: string; geom: unknown; mode?: string; tbl: unknown }
        Returns: number
      }
      _postgis_stats: {
        Args: { ""?: string; att_name: string; tbl: unknown }
        Returns: string
      }
      _st_3dintersects: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_contains: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_containsproperly: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_coveredby:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      _st_covers:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      _st_crosses: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_dwithin: {
        Args: {
          geog1: unknown
          geog2: unknown
          tolerance: number
          use_spheroid?: boolean
        }
        Returns: boolean
      }
      _st_equals: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      _st_intersects: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_linecrossingdirection: {
        Args: { line1: unknown; line2: unknown }
        Returns: number
      }
      _st_longestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      _st_maxdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      _st_orderingequals: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_overlaps: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_sortablehash: { Args: { geom: unknown }; Returns: number }
      _st_touches: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_voronoi: {
        Args: {
          clip?: unknown
          g1: unknown
          return_polygons?: boolean
          tolerance?: number
        }
        Returns: unknown
      }
      _st_within: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      _vh_book_request: {
        Args: { p_ends: string; p_request_id: string; p_starts: string }
        Returns: string
      }
      _vh_ensure_conversation: {
        Args: { p_buyer_id: string; p_listing_id: string }
        Returns: string
      }
      _vh_refresh_listing_offer_status: {
        Args: { p_listing_id: string }
        Returns: undefined
      }
      _vh_system_message: {
        Args: { p_body: string; p_conversation_id: string }
        Returns: undefined
      }
      accept_offer: { Args: { p_offer_id: string }; Returns: undefined }
      accept_viewing_proposal: {
        Args: { p_request_id: string }
        Returns: string
      }
      addauth: { Args: { "": string }; Returns: boolean }
      addgeometrycolumn:
        | {
            Args: {
              catalog_name: string
              column_name: string
              new_dim: number
              new_srid_in: number
              new_type: string
              schema_name: string
              table_name: string
              use_typmod?: boolean
            }
            Returns: string
          }
        | {
            Args: {
              column_name: string
              new_dim: number
              new_srid: number
              new_type: string
              schema_name: string
              table_name: string
              use_typmod?: boolean
            }
            Returns: string
          }
        | {
            Args: {
              column_name: string
              new_dim: number
              new_srid: number
              new_type: string
              table_name: string
              use_typmod?: boolean
            }
            Returns: string
          }
      admin_undo_sold: { Args: { p_listing_id: string }; Returns: undefined }
      akl_comparables: {
        Args: {
          p_cv_max?: number
          p_cv_min?: number
          p_exclude_key: string
          p_land_use?: string
          p_limit?: number
          p_suburb: string
        }
        Returns: {
          address_norm: string | null
          arealabel: string | null
          ct: string | null
          cv: number | null
          formatted_address: string | null
          gstflag: string | null
          improvement: string | null
          iv: number | null
          land_use_description: string | null
          latest_valuation_date: string | null
          legal: string | null
          lv: number | null
          objectid: number | null
          rate_account_key: string
          rateability: string | null
          rates_assessment_num: string | null
          valuation_date: string | null
          valuation_ref: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "nz_akl_rate_assessment"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      akl_suburb_median: { Args: { p_suburb: string }; Returns: number }
      book_viewing: {
        Args: {
          p_name: string
          p_open_home_id: string
          p_phone: string
          p_slot_starts_at: string
        }
        Returns: string
      }
      cancel_open_home: { Args: { p_open_home_id: string }; Returns: number }
      cancel_viewing: { Args: { p_viewing_id: string }; Returns: undefined }
      claim_message_notification: {
        Args: { p_conversation_id: string; p_to_buyer: boolean }
        Returns: boolean
      }
      confirm_unconditional: {
        Args: { p_offer_id: string }
        Returns: undefined
      }
      confirm_viewing_request: {
        Args: { p_minutes: number; p_request_id: string; p_starts_at: string }
        Returns: string
      }
      counter_offer: {
        Args: { p_amount: number; p_notes: string; p_offer_id: string }
        Returns: string
      }
      create_viewing_request: {
        Args: {
          p_date_from: string
          p_date_to: string
          p_days: number[]
          p_listing_id: string
          p_name: string
          p_note: string
          p_phone: string
          p_time_from: string
          p_time_to: string
        }
        Returns: string
      }
      crm_add_task: {
        Args: {
          p_buyer_id: string
          p_due_on: string
          p_listing_id: string
          p_title: string
        }
        Returns: string
      }
      crm_delete_task: { Args: { p_task_id: string }; Returns: undefined }
      crm_due_reminders: {
        Args: Record<PropertyKey, never>
        Returns: {
          due_on: string
          listing_title: string
          seller_id: string
          task_id: string
          title: string
        }[]
      }
      crm_email_status: {
        Args: { p_buyer_id: string; p_listing_id: string }
        Returns: Json
      }
      crm_mark_reminded: { Args: { p_ids: string[] }; Returns: undefined }
      crm_my_optout: { Args: { p_listing_id: string }; Returns: boolean }
      crm_record_email: {
        Args: {
          p_body: string
          p_buyer_id: string
          p_listing_id: string
          p_subject: string
          p_template: string
        }
        Returns: Json
      }
      crm_record_optout: {
        Args: { p_buyer_id: string; p_listing_id: string; p_source: string }
        Returns: undefined
      }
      crm_set_my_optout: {
        Args: { p_listing_id: string; p_opt_out: boolean }
        Returns: undefined
      }
      crm_set_task_done: {
        Args: { p_done: boolean; p_task_id: string }
        Returns: undefined
      }
      crm_update_lead: {
        Args: {
          p_buyer_id: string
          p_clear_stage: boolean
          p_listing_id: string
          p_notes: string
          p_stage: string
          p_temperature: string
        }
        Returns: undefined
      }
      decline_offer: {
        Args: { p_offer_id: string; p_reason: string }
        Returns: undefined
      }
      decline_viewing_request: {
        Args: { p_reason: string; p_request_id: string }
        Returns: undefined
      }
      disablelongtransactions: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      dropgeometrycolumn:
        | {
            Args: {
              catalog_name: string
              column_name: string
              schema_name: string
              table_name: string
            }
            Returns: string
          }
        | {
            Args: {
              column_name: string
              schema_name: string
              table_name: string
            }
            Returns: string
          }
        | { Args: { column_name: string; table_name: string }; Returns: string }
      dropgeometrytable:
        | {
            Args: {
              catalog_name: string
              schema_name: string
              table_name: string
            }
            Returns: string
          }
        | { Args: { schema_name: string; table_name: string }; Returns: string }
        | { Args: { table_name: string }; Returns: string }
      enablelongtransactions: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      ensure_enum_matches: {
        Args: { p_expected: string[]; p_typname: string }
        Returns: undefined
      }
      equals: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      expire_viewing_requests: {
        Args: { p_listing_id: string }
        Returns: number
      }
      gen_short_id: { Args: Record<PropertyKey, never>; Returns: string }
      geometry: { Args: { "": string }; Returns: unknown }
      geometry_above: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_below: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_cmp: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      geometry_contained_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_contains: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_contains_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_distance_box: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      geometry_distance_centroid: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      geometry_eq: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_ge: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_gt: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_le: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_left: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_lt: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overabove: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overbelow: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overlaps: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overlaps_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overleft: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overright: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_right: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_same: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_same_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_within: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geomfromewkt: { Args: { "": string }; Returns: unknown }
      get_document_download_counts: {
        Args: { p_listing_id: string }
        Returns: {
          buyer_downloads: number
          document_id: string
        }[]
      }
      get_listing_viewing_availability: {
        Args: { p_listing_id: string }
        Returns: {
          booked_count: number
          ends_at: string
          id: string
          kind: string
          max_attendees: number
          notes: string
          slot_minutes: number
          starts_at: string
          taken_slots: string[]
        }[]
      }
      get_unread_message_count: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      gettransactionid: { Args: Record<PropertyKey, never>; Returns: unknown }
      hit_rate_limit: {
        Args: {
          p_bucket: string
          p_limit: number
          p_subject: string
          p_window_seconds: number
        }
        Returns: boolean
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_listing_live: { Args: { p_listing_id: string }; Returns: boolean }
      is_listing_public: { Args: { p_listing_id: string }; Returns: boolean }
      list_my_conversations: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          last_body: string
          last_kind: string
          last_message_at: string
          listing_id: string
          listing_region: string
          listing_slug: string
          listing_status: string
          listing_suburb: string
          listing_title: string
          other_name: string
          role: string
          unread: number
        }[]
      }
      listing_has_activity: { Args: { p_listing_id: string }; Returns: boolean }
      listing_ready_to_buy: {
        Args: { p_disclosures: Json; p_listing_id: string }
        Returns: boolean
      }
      longtransactionsenabled: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      mark_conversation_read: {
        Args: { p_conversation_id: string }
        Returns: undefined
      }
      mark_sold_outside: {
        Args: { p_listing_id: string; p_price?: number }
        Returns: undefined
      }
      mark_verification_docs_deleted: {
        Args: { p_id: string }
        Returns: undefined
      }
      marketplace_listing_by_slug: {
        Args: { p_slug: string }
        Returns: {
          asking_price: number
          bathrooms: number
          bedrooms: number
          beo_amount: number
          chattels: string[]
          description: string
          disclosures: Json
          display_address_masked: boolean
          floor_area_sqm: number
          formatted_address: string
          headline: string
          id: string
          land_area_sqm: number
          lat: number
          lng: number
          member_id: string
          method_of_sale: string
          pack_tier: string
          parking: number
          postcode: string
          price_text: string
          property_type: string
          published_at: string
          ready_to_buy: boolean
          region: string
          short_id: string
          slug: string
          status: string
          street_address: string
          suburb: string
          tender_close_at: string
          valuation_confidence: number
          valuation_estimate: number
          valuation_high: number
          valuation_low: number
          year_built: number
        }[]
      }
      marketplace_listings_geom: {
        Args: { p_ids: string[] }
        Returns: {
          id: string
          lat: number
          lng: number
        }[]
      }
      marketplace_search_in_bbox: {
        Args: {
          p_limit?: number
          p_max_lat?: number
          p_max_lng?: number
          p_max_price?: number
          p_min_baths?: number
          p_min_beds?: number
          p_min_floor?: number
          p_min_land?: number
          p_min_lat?: number
          p_min_lng?: number
          p_min_price?: number
          p_offset?: number
          p_property_type?: string
          p_ready_to_buy?: boolean
          p_search?: string
          p_sort?: string
          p_suburb?: string
        }
        Returns: {
          asking_price: number
          bathrooms: number
          bedrooms: number
          cover_url: string
          floor_area_sqm: number
          formatted_address: string
          id: string
          land_area_sqm: number
          lat: number
          lng: number
          match_rank: number
          method_of_sale: string
          pack_tier: string
          parking: number
          postcode: string
          price_text: string
          property_type: string
          published_at: string
          ready_to_buy: boolean
          region: string
          search_rank_boost: number
          short_id: string
          slug: string
          status: string
          street_address: string
          suburb: string
          total_count: number
          valuation_estimate: number
          year_built: number
        }[]
      }
      marketplace_suburb_summary: {
        Args: { p_slug: string }
        Returns: {
          active_listings_count: number
          id: string
          live_listings_count: number
          median_sale_price: number
          name: string
          region: string
          slug: string
        }[]
      }
      my_negotiations: { Args: Record<PropertyKey, never>; Returns: Json }
      ops_dashboard_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      ops_funnels: { Args: Record<PropertyKey, never>; Returns: Json }
      populate_geometry_columns:
        | { Args: { tbl_oid: unknown; use_typmod?: boolean }; Returns: number }
        | { Args: { use_typmod?: boolean }; Returns: string }
      postgis_constraint_dims: {
        Args: { geomcolumn: string; geomschema: string; geomtable: string }
        Returns: number
      }
      postgis_constraint_srid: {
        Args: { geomcolumn: string; geomschema: string; geomtable: string }
        Returns: number
      }
      postgis_constraint_type: {
        Args: { geomcolumn: string; geomschema: string; geomtable: string }
        Returns: string
      }
      postgis_extensions_upgrade: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_full_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_geos_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_lib_build_date: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_lib_revision: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_lib_version: { Args: Record<PropertyKey, never>; Returns: string }
      postgis_libjson_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_liblwgeom_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_libprotobuf_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_libxml_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_proj_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_scripts_build_date: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_scripts_installed: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_scripts_released: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_svn_version: { Args: Record<PropertyKey, never>; Returns: string }
      postgis_type_name: {
        Args: {
          coord_dimension: number
          geomname: string
          use_new_name?: boolean
        }
        Returns: string
      }
      postgis_version: { Args: Record<PropertyKey, never>; Returns: string }
      postgis_wagyu_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      recount_active_listings: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      refresh_listings_search: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      request_document_download: {
        Args: { p_document_id: string }
        Returns: string
      }
      resolve_unit_of_property: {
        Args: { p_address: string }
        Returns: {
          address_norm: string
          unit_of_property_id: string
        }[]
      }
      review_verification: {
        Args: {
          p_approved: boolean
          p_reason: string
          p_verification_id: string
        }
        Returns: undefined
      }
      sale_fell_through: {
        Args: { p_offer_id: string; p_reason?: string }
        Returns: undefined
      }
      seller_listing_insights: { Args: { p_listing_id: string }; Returns: Json }
      seller_pipeline: { Args: Record<PropertyKey, never>; Returns: Json }
      send_listing_message: {
        Args: { p_body: string; p_conversation_id: string }
        Returns: string
      }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      slugify: { Args: { value: string }; Returns: string }
      st_3dclosestpoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_3ddistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_3dintersects: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_3dlongestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_3dmakebox: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_3dmaxdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_3dshortestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_addpoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_angle:
        | { Args: { line1: unknown; line2: unknown }; Returns: number }
        | {
            Args: { pt1: unknown; pt2: unknown; pt3: unknown; pt4?: unknown }
            Returns: number
          }
      st_area:
        | { Args: { geog: unknown; use_spheroid?: boolean }; Returns: number }
        | { Args: { "": string }; Returns: number }
      st_asencodedpolyline: {
        Args: { geom: unknown; nprecision?: number }
        Returns: string
      }
      st_asewkt: { Args: { "": string }; Returns: string }
      st_asgeojson:
        | {
            Args: { geog: unknown; maxdecimaldigits?: number; options?: number }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; options?: number }
            Returns: string
          }
        | {
            Args: {
              geom_column?: string
              maxdecimaldigits?: number
              pretty_bool?: boolean
              r: Record<string, unknown>
            }
            Returns: string
          }
        | { Args: { "": string }; Returns: string }
      st_asgml:
        | {
            Args: {
              geog: unknown
              id?: string
              maxdecimaldigits?: number
              nprefix?: string
              options?: number
            }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; options?: number }
            Returns: string
          }
        | { Args: { "": string }; Returns: string }
        | {
            Args: {
              geog: unknown
              id?: string
              maxdecimaldigits?: number
              nprefix?: string
              options?: number
              version: number
            }
            Returns: string
          }
        | {
            Args: {
              geom: unknown
              id?: string
              maxdecimaldigits?: number
              nprefix?: string
              options?: number
              version: number
            }
            Returns: string
          }
      st_askml:
        | {
            Args: { geog: unknown; maxdecimaldigits?: number; nprefix?: string }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; nprefix?: string }
            Returns: string
          }
        | { Args: { "": string }; Returns: string }
      st_aslatlontext: {
        Args: { geom: unknown; tmpl?: string }
        Returns: string
      }
      st_asmarc21: { Args: { format?: string; geom: unknown }; Returns: string }
      st_asmvtgeom: {
        Args: {
          bounds: unknown
          buffer?: number
          clip_geom?: boolean
          extent?: number
          geom: unknown
        }
        Returns: unknown
      }
      st_assvg:
        | {
            Args: { geog: unknown; maxdecimaldigits?: number; rel?: number }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; rel?: number }
            Returns: string
          }
        | { Args: { "": string }; Returns: string }
      st_astext: { Args: { "": string }; Returns: string }
      st_astwkb:
        | {
            Args: {
              geom: unknown
              prec?: number
              prec_m?: number
              prec_z?: number
              with_boxes?: boolean
              with_sizes?: boolean
            }
            Returns: string
          }
        | {
            Args: {
              geom: unknown[]
              ids: number[]
              prec?: number
              prec_m?: number
              prec_z?: number
              with_boxes?: boolean
              with_sizes?: boolean
            }
            Returns: string
          }
      st_asx3d: {
        Args: { geom: unknown; maxdecimaldigits?: number; options?: number }
        Returns: string
      }
      st_azimuth:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: number }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: number }
      st_boundingdiagonal: {
        Args: { fits?: boolean; geom: unknown }
        Returns: unknown
      }
      st_buffer:
        | {
            Args: { geom: unknown; options?: string; radius: number }
            Returns: unknown
          }
        | {
            Args: { geom: unknown; quadsegs: number; radius: number }
            Returns: unknown
          }
      st_centroid: { Args: { "": string }; Returns: unknown }
      st_clipbybox2d: {
        Args: { box: unknown; geom: unknown }
        Returns: unknown
      }
      st_closestpoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_collect: { Args: { geom1: unknown; geom2: unknown }; Returns: unknown }
      st_concavehull: {
        Args: {
          param_allow_holes?: boolean
          param_geom: unknown
          param_pctconvex: number
        }
        Returns: unknown
      }
      st_contains: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_containsproperly: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_coorddim: { Args: { geometry: unknown }; Returns: number }
      st_coveredby:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_covers:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_crosses: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_curvetoline: {
        Args: { flags?: number; geom: unknown; tol?: number; toltype?: number }
        Returns: unknown
      }
      st_delaunaytriangles: {
        Args: { flags?: number; g1: unknown; tolerance?: number }
        Returns: unknown
      }
      st_difference: {
        Args: { geom1: unknown; geom2: unknown; gridsize?: number }
        Returns: unknown
      }
      st_disjoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_distance:
        | {
            Args: { geog1: unknown; geog2: unknown; use_spheroid?: boolean }
            Returns: number
          }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: number }
      st_distancesphere:
        | { Args: { geom1: unknown; geom2: unknown }; Returns: number }
        | {
            Args: { geom1: unknown; geom2: unknown; radius: number }
            Returns: number
          }
      st_distancespheroid: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_dwithin: {
        Args: {
          geog1: unknown
          geog2: unknown
          tolerance: number
          use_spheroid?: boolean
        }
        Returns: boolean
      }
      st_equals: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_expand:
        | { Args: { box: unknown; dx: number; dy: number }; Returns: unknown }
        | {
            Args: { box: unknown; dx: number; dy: number; dz?: number }
            Returns: unknown
          }
        | {
            Args: {
              dm?: number
              dx: number
              dy: number
              dz?: number
              geom: unknown
            }
            Returns: unknown
          }
      st_force3d: { Args: { geom: unknown; zvalue?: number }; Returns: unknown }
      st_force3dm: {
        Args: { geom: unknown; mvalue?: number }
        Returns: unknown
      }
      st_force3dz: {
        Args: { geom: unknown; zvalue?: number }
        Returns: unknown
      }
      st_force4d: {
        Args: { geom: unknown; mvalue?: number; zvalue?: number }
        Returns: unknown
      }
      st_generatepoints:
        | { Args: { area: unknown; npoints: number }; Returns: unknown }
        | {
            Args: { area: unknown; npoints: number; seed: number }
            Returns: unknown
          }
      st_geogfromtext: { Args: { "": string }; Returns: unknown }
      st_geographyfromtext: { Args: { "": string }; Returns: unknown }
      st_geohash:
        | { Args: { geog: unknown; maxchars?: number }; Returns: string }
        | { Args: { geom: unknown; maxchars?: number }; Returns: string }
      st_geomcollfromtext: { Args: { "": string }; Returns: unknown }
      st_geometricmedian: {
        Args: {
          fail_if_not_converged?: boolean
          g: unknown
          max_iter?: number
          tolerance?: number
        }
        Returns: unknown
      }
      st_geometryfromtext: { Args: { "": string }; Returns: unknown }
      st_geomfromewkt: { Args: { "": string }; Returns: unknown }
      st_geomfromgeojson:
        | { Args: { "": Json }; Returns: unknown }
        | { Args: { "": Json }; Returns: unknown }
        | { Args: { "": string }; Returns: unknown }
      st_geomfromgml: { Args: { "": string }; Returns: unknown }
      st_geomfromkml: { Args: { "": string }; Returns: unknown }
      st_geomfrommarc21: { Args: { marc21xml: string }; Returns: unknown }
      st_geomfromtext: { Args: { "": string }; Returns: unknown }
      st_gmltosql: { Args: { "": string }; Returns: unknown }
      st_hasarc: { Args: { geometry: unknown }; Returns: boolean }
      st_hausdorffdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_hexagon: {
        Args: { cell_i: number; cell_j: number; origin?: unknown; size: number }
        Returns: unknown
      }
      st_hexagongrid: {
        Args: { bounds: unknown; size: number }
        Returns: Record<string, unknown>[]
      }
      st_interpolatepoint: {
        Args: { line: unknown; point: unknown }
        Returns: number
      }
      st_intersection: {
        Args: { geom1: unknown; geom2: unknown; gridsize?: number }
        Returns: unknown
      }
      st_intersects:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_isvaliddetail: {
        Args: { flags?: number; geom: unknown }
        Returns: Database["public"]["CompositeTypes"]["valid_detail"]
        SetofOptions: {
          from: "*"
          to: "valid_detail"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      st_length:
        | { Args: { geog: unknown; use_spheroid?: boolean }; Returns: number }
        | { Args: { "": string }; Returns: number }
      st_letters: { Args: { font?: Json; letters: string }; Returns: unknown }
      st_linecrossingdirection: {
        Args: { line1: unknown; line2: unknown }
        Returns: number
      }
      st_linefromencodedpolyline: {
        Args: { nprecision?: number; txtin: string }
        Returns: unknown
      }
      st_linefromtext: { Args: { "": string }; Returns: unknown }
      st_linelocatepoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_linetocurve: { Args: { geometry: unknown }; Returns: unknown }
      st_locatealong: {
        Args: { geometry: unknown; leftrightoffset?: number; measure: number }
        Returns: unknown
      }
      st_locatebetween: {
        Args: {
          frommeasure: number
          geometry: unknown
          leftrightoffset?: number
          tomeasure: number
        }
        Returns: unknown
      }
      st_locatebetweenelevations: {
        Args: { fromelevation: number; geometry: unknown; toelevation: number }
        Returns: unknown
      }
      st_longestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_makebox2d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_makeline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_makevalid: {
        Args: { geom: unknown; params: string }
        Returns: unknown
      }
      st_maxdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_minimumboundingcircle: {
        Args: { inputgeom: unknown; segs_per_quarter?: number }
        Returns: unknown
      }
      st_mlinefromtext: { Args: { "": string }; Returns: unknown }
      st_mpointfromtext: { Args: { "": string }; Returns: unknown }
      st_mpolyfromtext: { Args: { "": string }; Returns: unknown }
      st_multilinestringfromtext: { Args: { "": string }; Returns: unknown }
      st_multipointfromtext: { Args: { "": string }; Returns: unknown }
      st_multipolygonfromtext: { Args: { "": string }; Returns: unknown }
      st_node: { Args: { g: unknown }; Returns: unknown }
      st_normalize: { Args: { geom: unknown }; Returns: unknown }
      st_offsetcurve: {
        Args: { distance: number; line: unknown; params?: string }
        Returns: unknown
      }
      st_orderingequals: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_overlaps: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_perimeter: {
        Args: { geog: unknown; use_spheroid?: boolean }
        Returns: number
      }
      st_pointfromtext: { Args: { "": string }; Returns: unknown }
      st_pointm: {
        Args: {
          mcoordinate: number
          srid?: number
          xcoordinate: number
          ycoordinate: number
        }
        Returns: unknown
      }
      st_pointz: {
        Args: {
          srid?: number
          xcoordinate: number
          ycoordinate: number
          zcoordinate: number
        }
        Returns: unknown
      }
      st_pointzm: {
        Args: {
          mcoordinate: number
          srid?: number
          xcoordinate: number
          ycoordinate: number
          zcoordinate: number
        }
        Returns: unknown
      }
      st_polyfromtext: { Args: { "": string }; Returns: unknown }
      st_polygonfromtext: { Args: { "": string }; Returns: unknown }
      st_project: {
        Args: { azimuth: number; distance: number; geog: unknown }
        Returns: unknown
      }
      st_quantizecoordinates: {
        Args: {
          g: unknown
          prec_m?: number
          prec_x: number
          prec_y?: number
          prec_z?: number
        }
        Returns: unknown
      }
      st_reduceprecision: {
        Args: { geom: unknown; gridsize: number }
        Returns: unknown
      }
      st_relate: { Args: { geom1: unknown; geom2: unknown }; Returns: string }
      st_removerepeatedpoints: {
        Args: { geom: unknown; tolerance?: number }
        Returns: unknown
      }
      st_segmentize: {
        Args: { geog: unknown; max_segment_length: number }
        Returns: unknown
      }
      st_setsrid:
        | { Args: { geog: unknown; srid: number }; Returns: unknown }
        | { Args: { geom: unknown; srid: number }; Returns: unknown }
      st_sharedpaths: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_shortestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_simplifypolygonhull: {
        Args: { geom: unknown; is_outer?: boolean; vertex_fraction: number }
        Returns: unknown
      }
      st_split: { Args: { geom1: unknown; geom2: unknown }; Returns: unknown }
      st_square: {
        Args: { cell_i: number; cell_j: number; origin?: unknown; size: number }
        Returns: unknown
      }
      st_squaregrid: {
        Args: { bounds: unknown; size: number }
        Returns: Record<string, unknown>[]
      }
      st_srid:
        | { Args: { geog: unknown }; Returns: number }
        | { Args: { geom: unknown }; Returns: number }
      st_subdivide: {
        Args: { geom: unknown; gridsize?: number; maxvertices?: number }
        Returns: unknown[]
      }
      st_swapordinates: {
        Args: { geom: unknown; ords: unknown }
        Returns: unknown
      }
      st_symdifference: {
        Args: { geom1: unknown; geom2: unknown; gridsize?: number }
        Returns: unknown
      }
      st_symmetricdifference: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_tileenvelope: {
        Args: {
          bounds?: unknown
          margin?: number
          x: number
          y: number
          zoom: number
        }
        Returns: unknown
      }
      st_touches: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_transform:
        | {
            Args: { from_proj: string; geom: unknown; to_proj: string }
            Returns: unknown
          }
        | {
            Args: { from_proj: string; geom: unknown; to_srid: number }
            Returns: unknown
          }
        | { Args: { geom: unknown; to_proj: string }; Returns: unknown }
      st_triangulatepolygon: { Args: { g1: unknown }; Returns: unknown }
      st_union:
        | { Args: { geom1: unknown; geom2: unknown }; Returns: unknown }
        | {
            Args: { geom1: unknown; geom2: unknown; gridsize: number }
            Returns: unknown
          }
      st_voronoilines: {
        Args: { extend_to?: unknown; g1: unknown; tolerance?: number }
        Returns: unknown
      }
      st_voronoipolygons: {
        Args: { extend_to?: unknown; g1: unknown; tolerance?: number }
        Returns: unknown
      }
      st_within: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_wkbtosql: { Args: { wkb: string }; Returns: unknown }
      st_wkttosql: { Args: { "": string }; Returns: unknown }
      st_wrapx: {
        Args: { geom: unknown; move: number; wrap: number }
        Returns: unknown
      }
      start_listing_enquiry: {
        Args: { p_body: string; p_listing_id: string }
        Returns: string
      }
      submit_offer: {
        Args: {
          p_amount: number
          p_conditions: string[]
          p_expires_at: string
          p_listing_id: string
          p_notes: string
          p_settlement_date: string
        }
        Returns: string
      }
      submit_verification: {
        Args: {
          p_address_proof_path: string
          p_id_doc_path: string
          p_id_doc_type: string
          p_notes: Json
          p_selfie_path: string
        }
        Returns: string
      }
      unaccent_safe: { Args: { value: string }; Returns: string }
      unlockrows: { Args: { "": string }; Returns: number }
      updategeometrysrid: {
        Args: {
          catalogn_name: string
          column_name: string
          new_srid_in: number
          schema_name: string
          table_name: string
        }
        Returns: string
      }
      verification_docs_due: {
        Args: { p_days?: number; p_limit?: number }
        Returns: {
          id: string
          paths: string[]
          user_id: string
        }[]
      }
      verification_orphan_files: {
        Args: { p_days?: number; p_limit?: number }
        Returns: {
          name: string
        }[]
      }
      vh_pre_request: { Args: Record<PropertyKey, never>; Returns: undefined }
      withdraw_viewing_request: {
        Args: { p_request_id: string }
        Returns: undefined
      }
    }
    Enums: {
      document_type:
        | "lim"
        | "title"
        | "building_report"
        | "sale_purchase_agreement"
        | "floor_plan"
        | "other"
      document_visibility: "private" | "verified_buyers" | "public"
      enquiry_status: "new" | "read" | "replied" | "archived"
      listing_status:
        | "draft"
        | "pending_review"
        | "live"
        | "under_offer"
        | "sold"
        | "withdrawn"
        | "rejected"
        | "payment_hold"
      media_type: "photo" | "floor_plan" | "video" | "tour_3d"
      method_of_sale: "asking_price" | "negotiation" | "tender" | "beo"
      offer_status:
        | "submitted"
        | "countered"
        | "accepted"
        | "declined"
        | "withdrawn"
        | "expired"
      pack_tier: "starter" | "pro" | "elite"
      property_type:
        | "house"
        | "apartment"
        | "townhouse"
        | "unit"
        | "section"
        | "lifestyle"
        | "other"
      user_role: "member" | "moderator" | "admin"
      verification_doc_type: "id_document" | "proof_of_address" | "selfie"
      verification_status: "pending" | "approved" | "rejected"
    }
    CompositeTypes: {
      geometry_dump: {
        path: number[] | null
        geom: unknown
      }
      valid_detail: {
        valid: boolean | null
        reason: string | null
        location: unknown
      }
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
      document_type: [
        "lim",
        "title",
        "building_report",
        "sale_purchase_agreement",
        "floor_plan",
        "other",
      ],
      document_visibility: ["private", "verified_buyers", "public"],
      enquiry_status: ["new", "read", "replied", "archived"],
      listing_status: [
        "draft",
        "pending_review",
        "live",
        "under_offer",
        "sold",
        "withdrawn",
        "rejected",
        "payment_hold",
      ],
      media_type: ["photo", "floor_plan", "video", "tour_3d"],
      method_of_sale: ["asking_price", "negotiation", "tender", "beo"],
      offer_status: [
        "submitted",
        "countered",
        "accepted",
        "declined",
        "withdrawn",
        "expired",
      ],
      pack_tier: ["starter", "pro", "elite"],
      property_type: [
        "house",
        "apartment",
        "townhouse",
        "unit",
        "section",
        "lifestyle",
        "other",
      ],
      user_role: ["member", "moderator", "admin"],
      verification_doc_type: ["id_document", "proof_of_address", "selfie"],
      verification_status: ["pending", "approved", "rejected"],
    },
  },
} as const
