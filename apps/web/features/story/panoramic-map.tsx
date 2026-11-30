'use client';
import Link from 'next/link';
import { useRef, useState, type PointerEvent } from 'react';
import { WORLDS, worldRoute } from './catalog';
import { isStoryComplete, progressFor, type StoryProgress } from './progression';
import css from './panoramic-map.module.css';

type Props = { travelerId: string; records: readonly StoryProgress[] };
export function PanoramicJourneyMap({ travelerId, records }: Props) {
  const [zoom, setZoom] = useState(1);
  const viewport = useRef<HTMLDivElement>(null);
  const drag = useRef<{x:number; left:number; pointer:number}|null>(null);
  const onDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest('a,button')) return;
    drag.current = { x:event.clientX, left:event.currentTarget.scrollLeft, pointer:event.pointerId };
  };
  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current || drag.current.pointer !== event.pointerId) return;
    event.currentTarget.scrollLeft = drag.current.left - (event.clientX - drag.current.x);
  };
  const onUp = () => { drag.current = null; };
  const completed = (id:string) => {
    const story = WORLDS.flatMap(w=>w.stories).find(s=>s.id===id);
    return !!story && isStoryComplete(story, progressFor(id, travelerId, records));
  };
  const summaries = WORLDS.map(world => {
    const count = world.stories.filter(s => completed(s.id)).length;
    const percent = world.stories.length ? Math.floor(100*count/world.stories.length) : 0;
    return { world, count, percent, prepared:world.stories.length>0 };
  });
  return (
    <section className={css.section} aria-labelledby="panorama-title">
      <header className={css.heading}>
        <div>
          <p className={css.kicker}>Jornada Bíblica · mapa panorâmico</p>
          <h2 id="panorama-title">Uma história que atravessa gerações</h2>
          <p>Explore a linha bíblica. Deslize pelo mapa ou arraste com o mouse; selecione um território para consultar suas histórias.</p>
        </div>
        <div className={css.zoomControls} aria-label="Controles do mapa">
          <button type="button" onClick={()=>setZoom(z=>Math.max(0.8,+(z-0.2).toFixed(1)))} aria-label="Afastar mapa">−</button>
          <output aria-label="Ampliação do mapa">{Math.round(zoom*100)}%</output>
          <button type="button" onClick={()=>setZoom(z=>Math.min(1.6,+(z+0.2).toFixed(1)))} aria-label="Aproximar mapa">+</button>
          <button type="button" onClick={()=>{setZoom(1);viewport.current?.scrollTo({left:0,behavior:'smooth'})}}>Início</button>
        </div>
      </header>
      <div ref={viewport} className={css.viewport} tabIndex={0} aria-label="Mapa horizontal de nove territórios bíblicos" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onPointerLeave={onUp}>
        <ol className={css.landscape} style={{width:`${Math.round(2320*zoom)}px`}}>
          {summaries.map(({world,count,percent,prepared},index)=>(
            <li key={world.id} className={css.territory} style={{top:`${[18,42,17,46,21,43,14,43,20][index]}%`,left:`${3+index*10.65}%`}}>
              <span className={css.nodeNumber} aria-hidden="true">{String(world.order).padStart(2,'0')}</span>
              <div className={css.nodeCard}>
                <span className={css.symbol} aria-hidden="true">{world.symbol}</span>
                <h3>{world.title}</h3>
                <p>{world.description}</p>
                {prepared ? (
                  <>
                    <label className={css.progressLabel} htmlFor={`journey-progress-${world.id}`}>Histórias concluídas: {count}/{world.stories.length}</label>
                    <progress id={`journey-progress-${world.id}`} value={percent} max={100}/>
                    <span className={css.percent}>{percent}% · registro oficial</span>
                  </>
                ) : <span className={css.pending}>Conteúdo em preparação</span>}
                <Link href={worldRoute(world.id)}>Conhecer território <span aria-hidden="true">→</span></Link>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <p className={css.footer}>Nove territórios didáticos preservados do catálogo atual. Desbloqueios, estrelas de conquistas e missões opcionais serão integrados somente quando houver dados oficiais para isso.</p>
    </section>
  );
}
