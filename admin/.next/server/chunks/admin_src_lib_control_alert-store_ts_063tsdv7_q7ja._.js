module.exports=[15974,a=>{"use strict";var b=a.i(29047),c=a.i(75295),d=a.i(10827);let e=`a.id::text as id, a.instance_id::text as instance_id, a.rule_id::text as rule_id, a.severity, a.status,
  a.summary, a.value, a.opened_at, a.acknowledged_by::text as acknowledged_by, a.acknowledged_at, a.resolved_at`;a.s(["D",0,async function(a){return a.query(`select id::text as id, key, metric, comparator, threshold, severity, enabled, description
       from control.alert_rules order by key`)},"Q",0,async function(a,b){return a.query(`select ${e}, r.key as rule_key, i.name as instance_name, i.slug as instance_slug
       from control.alerts a
       join control.alert_rules r on r.id = a.rule_id
       join control.instances i on i.id = a.instance_id
      where ($1::text[] is null or a.status::text = any($1::text[]))
        and ($2::uuid is null or a.instance_id = $2::uuid)
      order by array_position(array['critical','warning','info']::text[], a.severity::text), a.opened_at desc
      limit 500`,[b.status?.length?b.status:null,b.instanceId??null])},"g",0,async function(a,d,f){return a.transaction(async a=>{let g=await (0,b.Z)(a,`update control.alerts a set status = 'acknowledged', acknowledged_by = $2::uuid, acknowledged_at = now()
        where a.id = $1::uuid and a.status = 'open' returning ${e}`,[f,d.id]);return g&&await (0,c.f)(a,d,{action:"alert.ack",targetType:"alert",targetId:f}),g})},"s",0,async function(a,d,e,f){return a.transaction(async a=>{let g=await (0,b.Z)(a,`update control.alert_rules set
          threshold = coalesce($2, threshold),
          comparator = coalesce($3, comparator),
          severity = coalesce($4::control.alert_severity, severity),
          enabled = coalesce($5, enabled),
          description = coalesce($6, description)
        where id = $1::uuid
        returning id::text as id, key, metric, comparator, threshold, severity, enabled, description`,[e,f.threshold??null,f.comparator??null,f.severity??null,f.enabled??null,f.description??null]);return g&&await (0,c.f)(a,d,{action:"alert_rule.update",targetType:"alert_rule",targetId:e,diff:f}),g})},"w",0,async function(a,c){return(0,b.Z)(a,`select ${e} from control.alerts a where a.id = $1::uuid`,[c])},"z",0,async function(a,c,e,f){let g=await (0,b.Z)(a,"select id::text as id from control.tickets where alert_id = $1::uuid",[e.id]);return g?await (0,d.k)(a,g.id):(0,d.f)(a,c,{instanceId:e.instance_id,type:"bug",priority:"critical"===e.severity?"urgent":"warning"===e.severity?"high":"normal",title:f??e.summary,body:`Založeno z upozorněn\xed: ${e.summary} (hodnota ${e.value??"?"}, otevřeno ${new Date(e.opened_at).toISOString()}).`,alertId:e.id})}])}];

//# sourceMappingURL=admin_src_lib_control_alert-store_ts_063tsdv7_q7ja._.js.map