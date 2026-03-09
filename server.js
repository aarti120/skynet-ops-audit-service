const express = require("express");
const { v4: uuidv4 } = require("uuid");
require("dotenv").config();

const app = express();
app.use(express.json());

let events = [];

const PORT = process.env.PORT || 3000;
const ENV = process.env.APP_ENV || "dev";

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "skynet-ops-audit-service",
    environment: ENV,
    timestamp: new Date().toISOString()
  });
});

app.post("/events", (req, res) => {

  const { type, tenantId, severity, message, source, metadata, occurredAt } = req.body;

  const validSeverity = ["info","warning","error","critical"];

  if(!tenantId || !message || !validSeverity.includes(severity)){
    return res.status(400).json({error:"Invalid payload"});
  }

  const event = {
    eventId: "evt_" + uuidv4(),
    type,
    tenantId,
    severity,
    message,
    source,
    metadata: metadata || {},
    occurredAt: occurredAt || new Date().toISOString(),
    storedAt: new Date().toISOString()
  };

  events.unshift(event);

  res.status(201).json({
    success:true,
    eventId:event.eventId,
    storedAt:event.storedAt
  });

});

app.get("/events", (req,res)=>{

  let { tenantId, severity, type, limit=20, offset=0 } = req.query;

  limit = parseInt(limit);
  offset = parseInt(offset);

  let filtered = events;

  if(tenantId) filtered = filtered.filter(e=>e.tenantId===tenantId);
  if(severity) filtered = filtered.filter(e=>e.severity===severity);
  if(type) filtered = filtered.filter(e=>e.type===type);

  const items = filtered.slice(offset, offset + limit);

  res.json({
    items,
    total:filtered.length,
    limit,
    offset
  });

});

app.get("/metrics-demo",(req,res)=>{

  const mode = req.query.mode;

  if(mode==="error"){
    return res.status(500).json({error:"Simulated error"});
  }

  if(mode==="slow"){
    setTimeout(()=>{
      res.json({status:"slow response"});
    },2000);
    return;
  }

  if(mode==="burst"){
    for(let i=0;i<5;i++){
      console.log("burst log event",i);
    }
  }

  res.json({status:"ok"});
});

app.listen(PORT,()=>{
  console.log(`Service running on port ${PORT}`);
});
