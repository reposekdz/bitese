---
name: Bitese WebRTC Calls
description: WebRTC call system architecture — signaling flow, frontend hook, backend events
---

## Architecture

**Backend signaling** (backend/app/__init__.py):
- `call_offer` → emits `incoming_call` with full caller metadata (name, avatar, call_type, call_id, offer)
- `call_answer` → emits `call_answered` back to caller
- `ice_candidate` → relays between peers
- `call_reject` → emits `call_rejected` with reason ('declined'/'busy')
- `call_end` → emits `call_ended`

**Backend REST** (advanced_features.py, calls_bp at /api/calls):
- POST /initiate → returns `{call: {...}, call_id: "..."}`
- PUT /<id>/answer, PUT /<id>/end
- GET /history → returns calls with caller_name, receiver_name, created_at

**Frontend hook** (frontend/src/hooks/useWebRTC.js):
- Uses Google STUN servers + openrelay TURN
- RTCPeerConnection + getUserMedia + ICE candidates
- Exported: initiateCall, answerCall, handleCallAnswered, handleIceCandidate, endCall, rejectCall, toggleMute, toggleCamera, flipCamera

**Frontend components**:
- CallScreen.js: full-screen, local PiP draggable video, minimizable
- IncomingCall.js: slides down from top, Web Audio API ringtone

**Store** (useCallStore in store.js):
- callState: 'idle'|'ringing'|'outgoing'|'active'|'ended'
- resetCall() clears all state

**Why:** WebRTC needs direct socket signaling on port 8000 — CRA proxy does not forward WebSocket traffic reliably.
