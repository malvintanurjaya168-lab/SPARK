'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TrendingUp, AlertTriangle, Info, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

type Category = {
  id: number;
  name: string;
  type: 'pelanggaran' | 'reward';
  severity: 'ringan' | 'sedang' | 'berat' | null;
  points_value: number;
};

const SEVERITY_META: Record<string, { label: string; className: string }> = {
  ringan: { label: 'Ringan', className: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  sedang: { label: 'Sedang', className: 'bg-orange-100 text-orange-800 border-orange-200' },
  berat: { label: 'Berat', className: 'bg-red-100 text-red-800 border-red-200' },
};

export default function PoinDanRewardPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/categories', { cache: 'no-store' });
        if (!res.ok) throw new Error('Gagal memuat kategori poin');
        const data: Category[] = await res.json();
        if (!cancelled) setCategories(data);
      } catch (error) {
        if (!cancelled) {
          console.error(error);
          toast.error(error instanceof Error ? error.message : 'Gagal memuat kategori poin');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const rewards = categories.filter((c) => c.type === 'reward').sort((a, b) => b.points_value - a.points_value);
  const violations = categories.filter((c) => c.type === 'pelanggaran').sort((a, b) => a.points_value - b.points_value);

  const renderList = (items: Category[], isReward: boolean) => {
    if (items.length === 0) {
      return (
        <div className="text-center py-10 text-slate-500 flex flex-col items-center">
          <Info className="h-8 w-8 text-slate-300 mb-2" />
          <p>{isReward ? 'Belum ada kategori reward yang dikonfigurasi.' : 'Belum ada kategori pelanggaran yang dikonfigurasi.'}</p>
        </div>
      );
    }
    return (
      <ul className="divide-y divide-slate-100">
        {items.map((cat) => (
          <li key={cat.id} className="flex items-center justify-between gap-4 py-3 px-1">
            <div className="flex items-center gap-3 min-w-0">
              <div className={`shrink-0 p-2 rounded-full ${isReward ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                {isReward ? <TrendingUp className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
              </div>
              <div className="min-w-0">
                <p className="font-medium text-slate-800 truncate">{cat.name}</p>
                {cat.severity && (
                  <Badge variant="outline" className={`mt-1 text-[10px] ${SEVERITY_META[cat.severity]?.className || ''}`}>
                    {SEVERITY_META[cat.severity]?.label || cat.severity}
                  </Badge>
                )}
              </div>
            </div>
            <span className={`shrink-0 font-bold text-lg ${isReward ? 'text-green-600' : 'text-red-600'}`}>
              {isReward ? `+${cat.points_value}` : cat.points_value}
            </span>
          </li>
        ))}
      </ul>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1B2A4A] tracking-tight">Poin, Reward & Pelanggaran</h1>
        <p className="text-slate-500">
          Daftar resmi cara mendapatkan dan kehilangan poin kedisiplinan Anda
        </p>
      </div>

      <Card className="shadow-sm">
        <CardHeader className="pb-0">
          <CardTitle className="text-lg flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#C5A55A]" />
            Kategori Poin Aktif
          </CardTitle>
          <CardDescription>
            Data berikut berasal langsung dari konfigurasi poin sekolah. Nilai poin dapat berubah sewaktu-waktu
            sesuai kebijakan kesiswaan.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          {loading ? (
            <p className="text-center py-8 text-slate-500">Memuat kategori...</p>
          ) : (
            <Tabs defaultValue="reward">
              <TabsList className="bg-transparent space-x-4 border-b w-full justify-start rounded-none">
                <TabsTrigger
                  value="reward"
                  className="data-[state=active]:border-b-2 data-[state=active]:border-green-600 data-[state=active]:shadow-none rounded-none px-4 pb-3"
                >
                  Reward ({rewards.length})
                </TabsTrigger>
                <TabsTrigger
                  value="pelanggaran"
                  className="data-[state=active]:border-b-2 data-[state=active]:border-red-600 data-[state=active]:shadow-none rounded-none px-4 pb-3"
                >
                  Pelanggaran ({violations.length})
                </TabsTrigger>
              </TabsList>
              <TabsContent value="reward" className="pt-2">
                {renderList(rewards, true)}
              </TabsContent>
              <TabsContent value="pelanggaran" className="pt-2">
                {renderList(violations, false)}
              </TabsContent>
            </Tabs>
          )}
        </CardContent>
      </Card>

      <div className="p-4 bg-blue-50 text-blue-800 rounded-xl text-sm flex gap-3 items-start">
        <Info className="h-5 w-5 shrink-0 text-blue-600 mt-0.5" />
        <p>
          Setiap catatan poin yang diajukan guru atau kesiswaan harus melalui validasi sebelum memengaruhi
          total poin Anda. Pantau riwayat poin Anda di menu <strong>Riwayat</strong>.
        </p>
      </div>
    </div>
  );
}
