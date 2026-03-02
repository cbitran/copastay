import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Calendar, Save, Lock, Unlock } from "lucide-react";

const DAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

interface AvailabilityData {
  date: string;
  is_available: boolean;
  price_per_night: number;
  min_nights: number;
}

const AvailabilityManager = () => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [availability, setAvailability] = useState<Record<string, AvailabilityData>>({});
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState("350");
  const [editMinNights, setEditMinNights] = useState("2");
  const [editAvailable, setEditAvailable] = useState(true);
  const [saving, setSaving] = useState(false);
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkStart, setBulkStart] = useState<string | null>(null);
  const [bulkEnd, setBulkEnd] = useState<string | null>(null);

  useEffect(() => {
    fetchAvailability();
  }, [currentMonth]);

  const fetchAvailability = async () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const startDate = `${year}-${String(month + 1).padStart(2, "0")}-01`;
    const endMonth = new Date(year, month + 3, 0);
    const endDate = `${endMonth.getFullYear()}-${String(endMonth.getMonth() + 1).padStart(2, "0")}-${endMonth.getDate()}`;

    const { data } = await supabase
      .from("availability")
      .select("*")
      .gte("date", startDate)
      .lte("date", endDate);

    const map: Record<string, AvailabilityData> = {};
    data?.forEach((d) => { map[d.date] = d; });
    setAvailability(map);
  };

  const getDaysInMonth = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const days: (number | null)[] = Array(firstDay).fill(null);
    for (let i = 1; i <= totalDays; i++) days.push(i);
    return days;
  };

  const getDateKey = (day: number) => {
    const m = currentMonth.getMonth() + 1;
    return `${currentMonth.getFullYear()}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  };

  const today = new Date().toISOString().split("T")[0];

  const selectDate = (key: string) => {
    if (bulkMode) {
      if (!bulkStart || (bulkStart && bulkEnd)) {
        setBulkStart(key);
        setBulkEnd(null);
      } else {
        setBulkEnd(key < bulkStart ? bulkStart : key);
        if (key < bulkStart) setBulkStart(key);
      }
      return;
    }
    setSelectedDate(key);
    const info = availability[key];
    setEditPrice(String(info?.price_per_night || 350));
    setEditMinNights(String(info?.min_nights || 2));
    setEditAvailable(info ? info.is_available : true);
  };

  const saveDate = async () => {
    if (!selectedDate) return;
    setSaving(true);
    await supabase.from("availability").upsert({
      date: selectedDate,
      is_available: editAvailable,
      price_per_night: parseFloat(editPrice) || 350,
      min_nights: parseInt(editMinNights) || 2,
    }, { onConflict: "date" });
    toast.success("Data atualizada!", { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
    setSaving(false);
    fetchAvailability();
  };

  const saveBulk = async (available: boolean) => {
    if (!bulkStart || !bulkEnd) return;
    setSaving(true);
    const dates: { date: string; is_available: boolean; price_per_night: number; min_nights: number }[] = [];
    const start = new Date(bulkStart + "T12:00:00");
    const end = new Date(bulkEnd + "T12:00:00");
    while (start <= end) {
      dates.push({
        date: start.toISOString().split("T")[0],
        is_available: available,
        price_per_night: parseFloat(editPrice) || 350,
        min_nights: parseInt(editMinNights) || 2,
      });
      start.setDate(start.getDate() + 1);
    }
    await supabase.from("availability").upsert(dates, { onConflict: "date" });
    toast.success(`${dates.length} datas atualizadas!`, { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
    setSaving(false);
    setBulkStart(null);
    setBulkEnd(null);
    fetchAvailability();
  };

  const isInBulkRange = (key: string) => {
    if (!bulkStart) return false;
    if (!bulkEnd) return key === bulkStart;
    return key >= bulkStart && key <= bulkEnd;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar size={20} /> Gestão de Disponibilidade
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Bulk mode toggle */}
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant={bulkMode ? "default" : "outline"}
            size="sm"
            onClick={() => { setBulkMode(!bulkMode); setBulkStart(null); setBulkEnd(null); setSelectedDate(null); }}
          >
            {bulkMode ? "Modo: Seleção em Lote" : "Modo: Data Individual"}
          </Button>
          {bulkMode && <span className="text-xs text-muted-foreground">Clique em duas datas para selecionar o intervalo</span>}
        </div>

        {/* Block/Unblock entire month */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Mês inteiro:</span>
          <Button
            variant="destructive"
            size="sm"
            disabled={saving}
            onClick={async () => {
              const year = currentMonth.getFullYear();
              const month = currentMonth.getMonth();
              const totalDays = new Date(year, month + 1, 0).getDate();
              const dates = [];
              for (let d = 1; d <= totalDays; d++) {
                const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                if (key <= today) continue;
                const info = availability[key];
                dates.push({
                  date: key,
                  is_available: false,
                  price_per_night: info?.price_per_night || parseFloat(editPrice) || 350,
                  min_nights: info?.min_nights || parseInt(editMinNights) || 2,
                });
              }
              if (dates.length === 0) return;
              setSaving(true);
              await supabase.from("availability").upsert(dates, { onConflict: "date" });
              toast.success(`${MONTHS[month]} inteiro bloqueado!`, { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
              setSaving(false);
              fetchAvailability();
            }}
          >
            <Lock size={12} className="mr-1" /> Bloquear {MONTHS[currentMonth.getMonth()]}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={saving}
            onClick={async () => {
              const year = currentMonth.getFullYear();
              const month = currentMonth.getMonth();
              const totalDays = new Date(year, month + 1, 0).getDate();
              const dates = [];
              for (let d = 1; d <= totalDays; d++) {
                const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                if (key <= today) continue;
                const info = availability[key];
                dates.push({
                  date: key,
                  is_available: true,
                  price_per_night: info?.price_per_night || parseFloat(editPrice) || 350,
                  min_nights: info?.min_nights || parseInt(editMinNights) || 2,
                });
              }
              if (dates.length === 0) return;
              setSaving(true);
              await supabase.from("availability").upsert(dates, { onConflict: "date" });
              toast.success(`${MONTHS[month]} inteiro liberado!`, { style: { background: "hsl(142, 71%, 45%)", color: "white", border: "none" } });
              setSaving(false);
              fetchAvailability();
            }}
          >
            <Unlock size={12} className="mr-1" /> Liberar {MONTHS[currentMonth.getMonth()]}
          </Button>
        </div>

        {/* Month nav */}
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))}>
            <ChevronLeft size={18} />
          </Button>
          <span className="font-display font-semibold text-foreground">
            {MONTHS[currentMonth.getMonth()]} {currentMonth.getFullYear()}
          </span>
          <Button variant="ghost" size="icon" onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))}>
            <ChevronRight size={18} />
          </Button>
        </div>

        {/* Calendar grid - multiple months */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[0, 1, 2].map((offset) => {
            const monthDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + offset);
            const year = monthDate.getFullYear();
            const month = monthDate.getMonth();
            const firstDay = new Date(year, month, 1).getDay();
            const totalDays = new Date(year, month + 1, 0).getDate();
            const days: (number | null)[] = Array(firstDay).fill(null);
            for (let i = 1; i <= totalDays; i++) days.push(i);
            const getKey = (day: number) => `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

            return (
              <div key={`${year}-${month}`} className="space-y-1">
                <h4 className="text-center text-xs font-semibold text-foreground">
                  {MONTHS[month]} {year}
                </h4>
                <div className="grid grid-cols-7 gap-0.5">
                  {DAYS.map((d) => (
                    <div key={d} className="text-center text-[10px] font-medium text-muted-foreground py-0.5">{d}</div>
                  ))}
                  {days.map((day, i) => {
                    if (!day) return <div key={`empty-${i}`} />;
                    const key = getKey(day);
                    const info = availability[key];
                    const isPast = key < today;
                    const available = info ? info.is_available : true;
                    const isSelected = key === selectedDate;
                    const inBulk = isInBulkRange(key);

                    return (
                      <button
                        key={key}
                        disabled={isPast}
                        onClick={() => selectDate(key)}
                        className={`aspect-square rounded flex flex-col items-center justify-center text-[10px] transition-all border ${
                          isPast
                            ? "text-muted-foreground/30 border-transparent cursor-not-allowed"
                            : isSelected || inBulk
                            ? "border-primary bg-primary/20 text-primary font-bold"
                            : available
                            ? "border-transparent bg-primary/5 text-primary hover:border-primary/40 cursor-pointer"
                            : "border-transparent bg-destructive/10 text-destructive/60 hover:border-destructive/40 cursor-pointer"
                        }`}
                      >
                        <span>{day}</span>
                        {info && !isPast && (
                          <span className="text-[7px] leading-none opacity-70">R${info.price_per_night}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Edit panel for individual date */}
        {selectedDate && !bulkMode && (
          <div className="border rounded-xl p-4 space-y-3 bg-muted/30">
            <h4 className="font-semibold text-sm text-foreground">
              Editando: {new Date(selectedDate + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" })}
            </h4>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label className="text-xs">Preço/noite (R$)</Label>
                <Input type="number" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label className="text-xs">Mín. noites</Label>
                <Input type="number" value={editMinNights} onChange={(e) => setEditMinNights(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label className="text-xs">Status</Label>
                <Button
                  variant={editAvailable ? "default" : "destructive"}
                  size="sm"
                  className="w-full mt-1"
                  onClick={() => setEditAvailable(!editAvailable)}
                >
                  {editAvailable ? <><Unlock size={12} className="mr-1" /> Disponível</> : <><Lock size={12} className="mr-1" /> Bloqueado</>}
                </Button>
              </div>
            </div>
            <Button onClick={saveDate} disabled={saving} size="sm">
              <Save size={14} className="mr-1" /> {saving ? "Salvando..." : "Salvar"}
            </Button>
          </div>
        )}

        {/* Bulk edit panel */}
        {bulkMode && bulkStart && bulkEnd && (
          <div className="border rounded-xl p-4 space-y-3 bg-muted/30">
            <h4 className="font-semibold text-sm text-foreground">
              Período: {new Date(bulkStart + "T12:00:00").toLocaleDateString("pt-BR")} → {new Date(bulkEnd + "T12:00:00").toLocaleDateString("pt-BR")}
            </h4>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Preço/noite (R$)</Label>
                <Input type="number" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label className="text-xs">Mín. noites</Label>
                <Input type="number" value={editMinNights} onChange={(e) => setEditMinNights(e.target.value)} className="mt-1" />
              </div>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => saveBulk(true)} disabled={saving} size="sm" variant="default">
                <Unlock size={14} className="mr-1" /> Liberar Período
              </Button>
              <Button onClick={() => saveBulk(false)} disabled={saving} size="sm" variant="destructive">
                <Lock size={14} className="mr-1" /> Bloquear Período
              </Button>
            </div>
          </div>
        )}

        {/* Legend */}
        <div className="flex items-center gap-4 text-xs text-muted-foreground pt-2">
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-primary/10 border border-primary/20" /> Disponível</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-destructive/10 border border-destructive/20" /> Bloqueado</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-primary/20 border-2 border-primary" /> Selecionado</span>
        </div>
      </CardContent>
    </Card>
  );
};

export default AvailabilityManager;
