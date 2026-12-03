"use client";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { number, signed, RecordData } from "./shared";

const metrics = { si_sdr_db: "SI-SDR", stoi: "STOI" };
const datasets = [
  { id: "controlled_target", title: "目标噪声测试集" },
  { id: "official_full", title: "原始官方测试集" },
];

export default function SeedContrast({ batch, onOpen }: { batch?: RecordData; onOpen: () => void }) {
  const [metric, setMetric] = useState<keyof typeof metrics>("si_sdr_db");
  if (!batch) return null;

  const rows = datasets.flatMap(({ id, title }) => {
    const row = batch.metrics?.find((m: RecordData) =>
      m.dataset === id && m.method === "E4-E3c" && m.metricId === metric);
    return row && Number.isFinite(row.value) && Number.isFinite(row.spread) ? [{ row, title }] : [];
  });
  const extent = Math.max(.0001, ...rows.map(({ row }) => Math.abs(row.value) + row.spread));
  const step = 10 ** Math.floor(Math.log10(extent));
  const bound = Math.ceil(extent / step) * step;
  const x = (value: number) => 250 + value / bound * 220;
  const places = metric === "si_sdr_db" ? 2 : 4;
  const axisDigits = Math.max(0, -Math.floor(Math.log10(step)));

  return <div className="seed-contrast">
    <div className="seed-contrast-heading">
      <div>
        <h3>适配后，两套测试集上的指标变化</h3>
        <p>场景适配模型 E4 减去同等训练预算的对照模型 E3c。正值表示适配后得分更高。</p>
      </div>
      <div className="segmented" role="group" aria-label="选择比较指标">
        {(Object.keys(metrics) as (keyof typeof metrics)[]).map(key =>
          <button key={key} className={metric === key ? "selected" : ""} aria-pressed={metric === key}
            onClick={() => setMetric(key)}>{metrics[key]}</button>)}
      </div>
    </div>
    <div className="seed-chart" aria-live="polite">
      {rows.map(({ row, title }) => <div className="seed-chart-row" key={row.dataset}>
        <div><strong>{title}</strong><span>{metrics[metric]} 平均差值</span></div>
        <svg viewBox="0 0 500 62" role="img" aria-label={`${title}，平均差值 ${signed(row.value, places)}，标准差 ${number(row.spread, places)}`}>
          <line x1="30" y1="22" x2="470" y2="22" stroke="#d5dfea" />
          <line x1="250" y1="2" x2="250" y2="40" stroke="#63778f" strokeDasharray="3 3" />
          <rect x={Math.min(x(0), x(row.value))} y="14" width={Math.abs(x(row.value) - x(0))}
            height="16" rx="2" fill={row.value < 0 ? "#ac6344" : "#3872a8"} />
          <g stroke="#20354a" strokeWidth="2">
            <line x1={x(row.value - row.spread)} x2={x(row.value + row.spread)} y1="22" y2="22" />
            {[-1, 1].map(sign => {
              const end = x(row.value + sign * row.spread);
              return <line key={sign} x1={end} x2={end} y1="16" y2="28" />;
            })}
          </g>
          {[-bound, 0, bound].map(tick =>
            <text key={tick} x={x(tick)} y="56" textAnchor="middle" fontSize="15" fill="#526274">
              {tick === 0 ? "0" : signed(tick, axisDigits)}
            </text>)}
        </svg>
        <div className={`seed-value ${row.value < 0 ? "negative" : "positive"}`}>
          <strong>{signed(row.value, places)} <small>{row.unit}</small></strong>
          <span>标准差 {number(row.spread, places)} · n = {row.n}</span>
        </div>
      </div>)}
      {!rows.length && <p>当前记录缺少此指标。</p>}
    </div>
    <div className="seed-chart-note">
      <p>每条横线表示三个随机种子（17、29、43）的均值上下一个样本标准差。</p>
      <button className="text-button" onClick={onOpen}>查看测试条件 <ArrowUpRight size={14}/></button>
    </div>
  </div>;
}
