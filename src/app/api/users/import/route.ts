import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { getSession } from '@/lib/auth';
import { ROLES } from '@/lib/constants';

export async function POST(request: Request) {
  try {
    const session = await getSession(request as any);
    if (!session || session.role !== ROLES.KESISWAAN) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    console.log('Import request received:', body.length, 'items');
    
    if (!Array.isArray(body) || body.length === 0) {
      console.log('Invalid data format or empty array');
      return NextResponse.json({ message: 'Data import kosong atau format tidak valid' }, { status: 400 });
    }

    const failed: any[] = [];

    // Format data for insert, validating required fields per role.
    // Invalid rows are reported in `failed` instead of being inserted.
    const usersToInsert = body.map((user: any) => {
      const role = user.role?.toLowerCase() || 'siswa';
      const nomorInduk = user.nomor_induk?.toString()?.trim();
      const name = typeof user.name === 'string' ? user.name.trim() : user.name;
      let invalidReason: string | null = null;

      if (!nomorInduk || !name) {
        invalidReason = 'Nomor Induk dan Nama wajib diisi';
      }

      const baseData: any = {
        nomor_induk: nomorInduk,
        name,
        role: role,
        password: null, // Password null for first-time setup
      };

      // Handle role-specific fields
      if (role === 'guru') {
        baseData.wali_kelas = user.wali_kelas || null;
        baseData.kelas = null;
        baseData.angkatan = null;
      } else {
        // Default to siswa
        baseData.role = ROLES.SISWA;
        const kelas = user.kelas?.toString()?.trim() || '';
        const angkatan = user.angkatan?.toString()?.trim() || '';
        if (!invalidReason) {
          if (!kelas && !angkatan) invalidReason = 'Kelas dan Angkatan wajib diisi';
          else if (!kelas) invalidReason = 'Kelas wajib diisi';
          else if (!angkatan) invalidReason = 'Angkatan wajib diisi';
        }
        baseData.kelas = kelas || null;
        baseData.angkatan = angkatan || null;
      }

      return { data: baseData, invalidReason };
    });

    const validUsers = usersToInsert.filter((u) => {
      if (u.invalidReason) {
        failed.push({
          nomor_induk: u.data.nomor_induk,
          name: u.data.name,
          reason: u.invalidReason,
        });
        return false;
      }
      return true;
    }).map((u) => u.data);

    console.log('Valid users to insert:', validUsers.length);

    if (validUsers.length === 0) {
      return NextResponse.json({
        success: 0,
        failed,
        message: 'Tidak ada data valid untuk diimport'
      }, { status: 400 });
    }

    let successCount = 0;

    // Insert users one by one to handle duplicates gracefully
    // Alternatively we could use upsert or batch insert, but this gives better error reporting per row
    for (const user of validUsers) {
      console.log('Inserting user:', user.nomor_induk, user.name);
      const { error } = await supabase
        .from('users')
        .insert([user]);
        
      if (error) {
        console.error('Insert error for user:', user.nomor_induk, error);
        let reason = error.message;
        if (error.code === '23505') reason = 'Nomor Induk sudah terdaftar';
        failed.push({ nomor_induk: user.nomor_induk, name: user.name, reason });
      } else {
        successCount++;
        console.log('Successfully inserted:', user.nomor_induk);
      }
    }

    console.log('Import completed:', successCount, 'success,', failed.length, 'failed');

    return NextResponse.json({
      success: successCount,
      failed,
      message: `Berhasil mengimport ${successCount} siswa. ${failed.length > 0 ? `${failed.length} data gagal.` : ''}`
    }, { status: 201 });
    
  } catch (error) {
    console.error('Import users error:', error);
    return NextResponse.json({ message: 'Terjadi kesalahan saat memproses import' }, { status: 500 });
  }
}
