// Dibuat otomatis dari skema Supabase. Jangan diubah manual; buat ulang setelah migrasi.
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      foto_nota: {
        Row: { dibuat_pada: string; id: number; nota_id: number; path: string }
        Insert: { dibuat_pada?: string; id?: never; nota_id: number; path: string }
        Update: { dibuat_pada?: string; id?: never; nota_id?: number; path?: string }
        Relationships: [
          {
            foreignKeyName: "foto_nota_nota_id_fkey"
            columns: ["nota_id"]
            isOneToOne: false
            referencedRelation: "nota"
            referencedColumns: ["id"]
          },
        ]
      }
      layanan: {
        Row: {
          aktif: boolean
          deskripsi: string
          dibuat_pada: string
          harga: number
          id: number
          kategori: Database["public"]["Enums"]["kategori_layanan"]
          lama_hari: number
          nama: string
          satuan: Database["public"]["Enums"]["satuan_layanan"]
          urutan: number
        }
        Insert: {
          aktif?: boolean
          deskripsi?: string
          dibuat_pada?: string
          harga: number
          id?: never
          kategori?: Database["public"]["Enums"]["kategori_layanan"]
          lama_hari?: number
          nama: string
          satuan?: Database["public"]["Enums"]["satuan_layanan"]
          urutan?: number
        }
        Update: {
          aktif?: boolean
          deskripsi?: string
          dibuat_pada?: string
          harga?: number
          id?: never
          kategori?: Database["public"]["Enums"]["kategori_layanan"]
          lama_hari?: number
          nama?: string
          satuan?: Database["public"]["Enums"]["satuan_layanan"]
          urutan?: number
        }
        Relationships: []
      }
      nota: {
        Row: {
          antar: boolean
          catatan: string
          dibayar_pada: string | null
          dibayar_oleh: string | null
          dibuat_oleh: string | null
          dibuat_pada: string
          diperbarui_pada: string
          diskon: number
          estimasi_selesai: string | null
          express: boolean
          id: number
          jumlah_item: number | null
          kode: string
          metode_bayar: Database["public"]["Enums"]["metode_bayar"] | null
          pelanggan_id: number
          pesanan_id: number | null
          potongan_stempel: number
          rak: string
          rincian_item: string
          selesai_pada: string | null
          status: Database["public"]["Enums"]["status_nota"]
          status_bayar: Database["public"]["Enums"]["status_bayar"]
          token: string
          total: number
        }
        Insert: {
          antar?: boolean
          catatan?: string
          dibayar_pada?: string | null
          dibayar_oleh?: string | null
          dibuat_oleh?: string | null
          dibuat_pada?: string
          diperbarui_pada?: string
          diskon?: number
          estimasi_selesai?: string | null
          express?: boolean
          id?: never
          jumlah_item?: number | null
          kode?: string
          metode_bayar?: Database["public"]["Enums"]["metode_bayar"] | null
          pelanggan_id: number
          pesanan_id?: number | null
          potongan_stempel?: number
          rak?: string
          rincian_item?: string
          selesai_pada?: string | null
          status?: Database["public"]["Enums"]["status_nota"]
          status_bayar?: Database["public"]["Enums"]["status_bayar"]
          token?: string
          total?: number
        }
        Update: {
          antar?: boolean
          catatan?: string
          dibayar_pada?: string | null
          dibayar_oleh?: string | null
          dibuat_oleh?: string | null
          dibuat_pada?: string
          diperbarui_pada?: string
          diskon?: number
          estimasi_selesai?: string | null
          express?: boolean
          id?: never
          jumlah_item?: number | null
          kode?: string
          metode_bayar?: Database["public"]["Enums"]["metode_bayar"] | null
          pelanggan_id?: number
          pesanan_id?: number | null
          potongan_stempel?: number
          rak?: string
          rincian_item?: string
          selesai_pada?: string | null
          status?: Database["public"]["Enums"]["status_nota"]
          status_bayar?: Database["public"]["Enums"]["status_bayar"]
          token?: string
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "nota_dibuat_oleh_fkey"
            columns: ["dibuat_oleh"]
            isOneToOne: false
            referencedRelation: "profil"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nota_pelanggan_id_fkey"
            columns: ["pelanggan_id"]
            isOneToOne: false
            referencedRelation: "pelanggan"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nota_pesanan_id_fkey"
            columns: ["pesanan_id"]
            isOneToOne: false
            referencedRelation: "pesanan"
            referencedColumns: ["id"]
          },
        ]
      }
      nota_item: {
        Row: {
          harga: number
          id: number
          jumlah: number
          layanan_id: number | null
          nama_layanan: string
          nota_id: number
          satuan: Database["public"]["Enums"]["satuan_layanan"]
          subtotal: number | null
        }
        Insert: {
          harga: number
          id?: never
          jumlah: number
          layanan_id?: number | null
          nama_layanan: string
          nota_id: number
          satuan: Database["public"]["Enums"]["satuan_layanan"]
          subtotal?: number | null
        }
        Update: {
          harga?: number
          id?: never
          jumlah?: number
          layanan_id?: number | null
          nama_layanan?: string
          nota_id?: number
          satuan?: Database["public"]["Enums"]["satuan_layanan"]
          subtotal?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "nota_item_layanan_id_fkey"
            columns: ["layanan_id"]
            isOneToOne: false
            referencedRelation: "layanan"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nota_item_nota_id_fkey"
            columns: ["nota_id"]
            isOneToOne: false
            referencedRelation: "nota"
            referencedColumns: ["id"]
          },
        ]
      }
      pelanggan: {
        Row: {
          alamat: string
          catatan: string
          dibuat_pada: string
          id: number
          lat: number | null
          lng: number | null
          nama: string
          no_wa: string
          stempel: number
        }
        Insert: {
          alamat?: string
          catatan?: string
          dibuat_pada?: string
          id?: never
          lat?: number | null
          lng?: number | null
          nama: string
          no_wa: string
          stempel?: number
        }
        Update: {
          alamat?: string
          catatan?: string
          dibuat_pada?: string
          id?: never
          lat?: number | null
          lng?: number | null
          nama?: string
          no_wa?: string
          stempel?: number
        }
        Relationships: []
      }
      pengaturan: {
        Row: {
          alamat: string
          diperbarui_pada: string
          gratis_antar_km: number
          hadiah_stempel: string
          id: number
          jam_buka: Json
          ketentuan_nota: string
          lat: number | null
          link_maps: string
          link_ulasan: string
          lng: number | null
          nama_toko: string
          nilai_hadiah: number
          no_wa: string
          ongkir_per_km: number
          qris_path: string | null
          tagline: string
          target_stempel: number
          template_wa: Json
        }
        Insert: {
          alamat?: string
          diperbarui_pada?: string
          gratis_antar_km?: number
          hadiah_stempel?: string
          id?: number
          jam_buka?: Json
          ketentuan_nota?: string
          lat?: number | null
          link_maps?: string
          link_ulasan?: string
          lng?: number | null
          nama_toko: string
          nilai_hadiah?: number
          no_wa?: string
          ongkir_per_km?: number
          qris_path?: string | null
          tagline?: string
          target_stempel?: number
          template_wa?: Json
        }
        Update: {
          alamat?: string
          diperbarui_pada?: string
          gratis_antar_km?: number
          hadiah_stempel?: string
          id?: number
          jam_buka?: Json
          ketentuan_nota?: string
          lat?: number | null
          link_maps?: string
          link_ulasan?: string
          lng?: number | null
          nama_toko?: string
          nilai_hadiah?: number
          no_wa?: string
          ongkir_per_km?: number
          qris_path?: string | null
          tagline?: string
          target_stempel?: number
          template_wa?: Json
        }
        Relationships: []
      }
      pengeluaran: {
        Row: {
          dibuat_oleh: string | null
          dibuat_pada: string
          id: number
          jumlah: number
          kategori: string
          keterangan: string
          metode_bayar: Database["public"]["Enums"]["metode_bayar"]
          tanggal: string
        }
        Insert: {
          dibuat_oleh?: string | null
          dibuat_pada?: string
          id?: never
          jumlah: number
          kategori: string
          keterangan?: string
          metode_bayar?: Database["public"]["Enums"]["metode_bayar"]
          tanggal?: string
        }
        Update: {
          dibuat_oleh?: string | null
          dibuat_pada?: string
          id?: never
          jumlah?: number
          kategori?: string
          keterangan?: string
          metode_bayar?: Database["public"]["Enums"]["metode_bayar"]
          tanggal?: string
        }
        Relationships: []
      }
      tutup_kasir: {
        Row: {
          catatan: string
          dibuat_oleh: string | null
          dibuat_pada: string
          dihitung: number
          id: number
          modal_awal: number
          pengeluaran_tunai: number
          selisih: number | null
          seharusnya: number
          tanggal: string
          tunai_masuk: number
        }
        Insert: never
        Update: never
        Relationships: []
      }
      pesanan: {
        Row: {
          alamat: string
          catatan: string
          dibuat_pada: string
          id: number
          jadwal_jemput: string | null
          lat: number | null
          layanan: string
          lng: number | null
          nama: string
          no_wa: string
          nota_id: number | null
          status: Database["public"]["Enums"]["status_pesanan"]
        }
        Insert: {
          alamat: string
          catatan?: string
          dibuat_pada?: string
          id?: never
          jadwal_jemput?: string | null
          lat?: number | null
          layanan?: string
          lng?: number | null
          nama: string
          no_wa: string
          nota_id?: number | null
          status?: Database["public"]["Enums"]["status_pesanan"]
        }
        Update: {
          alamat?: string
          catatan?: string
          dibuat_pada?: string
          id?: never
          jadwal_jemput?: string | null
          lat?: number | null
          layanan?: string
          lng?: number | null
          nama?: string
          no_wa?: string
          nota_id?: number | null
          status?: Database["public"]["Enums"]["status_pesanan"]
        }
        Relationships: [
          {
            foreignKeyName: "pesanan_nota_id_fkey"
            columns: ["nota_id"]
            isOneToOne: false
            referencedRelation: "nota"
            referencedColumns: ["id"]
          },
        ]
      }
      profil: {
        Row: {
          aktif: boolean
          dibuat_pada: string
          id: string
          nama: string
          peran: Database["public"]["Enums"]["peran"]
        }
        Insert: {
          aktif?: boolean
          dibuat_pada?: string
          id: string
          nama?: string
          peran?: Database["public"]["Enums"]["peran"]
        }
        Update: {
          aktif?: boolean
          dibuat_pada?: string
          id?: string
          nama?: string
          peran?: Database["public"]["Enums"]["peran"]
        }
        Relationships: []
      }
      riwayat_status: {
        Row: {
          dibuat_oleh: string | null
          dibuat_pada: string
          id: number
          nota_id: number
          status: Database["public"]["Enums"]["status_nota"]
        }
        Insert: {
          dibuat_oleh?: string | null
          dibuat_pada?: string
          id?: never
          nota_id: number
          status: Database["public"]["Enums"]["status_nota"]
        }
        Update: {
          dibuat_oleh?: string | null
          dibuat_pada?: string
          id?: never
          nota_id?: number
          status?: Database["public"]["Enums"]["status_nota"]
        }
        Relationships: [
          {
            foreignKeyName: "riwayat_status_dibuat_oleh_fkey"
            columns: ["dibuat_oleh"]
            isOneToOne: false
            referencedRelation: "profil"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "riwayat_status_nota_id_fkey"
            columns: ["nota_id"]
            isOneToOne: false
            referencedRelation: "nota"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      buat_nota: { Args: { p_item: Json; p_nota: Json }; Returns: number }
      cari_nota: { Args: { p_hp4: string; p_kode: string }; Returns: string }
      cek_nota: { Args: { p_token: string }; Returns: Json }
      laporan_laba: {
        Args: { p_dari: string; p_sampai: string }
        Returns: { keluar: number; masuk: number; tanggal: string }[]
      }
      rekap_kasir: {
        Args: { p_tanggal: string }
        Returns: {
          jumlah_nota: number
          metode: Database["public"]["Enums"]["metode_bayar"]
          nama: string
          penerima: string | null
          total: number
        }[]
      }
      simpan_tutup_kasir: {
        Args: { p_catatan: string; p_dihitung: number; p_modal: number; p_tanggal: string }
        Returns: Database["public"]["Tables"]["tutup_kasir"]["Row"]
      }
      laporan_pendapatan: {
        Args: { p_dari: string; p_sampai: string }
        Returns: {
          belum_dibayar: number
          jumlah_nota: number
          pendapatan: number
          tanggal: string
        }[]
      }
    }
    Enums: {
      kategori_layanan: "kiloan" | "satuan" | "tambahan"
      metode_bayar: "tunai" | "transfer" | "qris"
      peran: "pemilik" | "karyawan"
      satuan_layanan: "kg" | "pcs" | "m2"
      status_bayar: "belum" | "lunas"
      status_nota: "diterima" | "dicuci" | "disetrika" | "siap" | "selesai" | "batal"
      status_pesanan: "baru" | "diproses" | "jadi_nota" | "batal"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type PublicSchema = Database["public"]

export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"]
export type TablesInsert<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Insert"]
export type TablesUpdate<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Update"]
export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T]

export const Constants = {
  public: {
    Enums: {
      kategori_layanan: ["kiloan", "satuan", "tambahan"],
      metode_bayar: ["tunai", "transfer", "qris"],
      peran: ["pemilik", "karyawan"],
      satuan_layanan: ["kg", "pcs", "m2"],
      status_bayar: ["belum", "lunas"],
      status_nota: ["diterima", "dicuci", "disetrika", "siap", "selesai", "batal"],
      status_pesanan: ["baru", "diproses", "jadi_nota", "batal"],
    },
  },
} as const
