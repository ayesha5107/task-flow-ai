"""
AI Service — OpenAI GPT-4o-mini powered features:
  • Natural language → task parsing
  • Batch task prioritization
  • Smart reminder scheduling
  • AI assistant chat
"""
import json
import time
import structlog
from typing import List, Optional
from datetime import datetime, timedelta
from openai import AsyncOpenAI
from tenacity import retry, stop_after_attempt, wait_exponential

from app.config import get_settings
from app.schemas.ai import (
    AITaskResult, PrioritizationResult, PrioritizedTask,
    AIChatResponse, ChatMessage
)
from app.models.task import TaskPriority

settings = get_settings()
log = structlog.get_logger()

client = AsyncOpenAI(api_key=settings.openai_api_key)

# ── System prompts ──────────────────────────────────────────────────────────

TASK_PARSER_PROMPT = """You are TaskFlow AI — an expert task management assistant.
Parse natural language input into structured task data.

Return ONLY valid JSON with these exact fields:
{
  "title": "concise action-oriented title",
  "description": "detailed description if mentioned",
  "priority": "critical|high|medium|low",
  "due_date": "ISO 8601 datetime or null",
  "estimated_hours": 1.0,
  "tags": "comma,separated,tags or null",
  "reminder_at": "ISO 8601 datetime or null",
  "reasoning": "brief explanation of priority choice"
}

Priority logic:
- critical: deadline today/tomorrow, blocking others, urgent keywords
- high: this week, important project, assigned by someone
- medium: general work items, no hard deadline
- low: nice-to-have, someday, research

Current datetime: {now}"""

PRIORITIZER_PROMPT = """You are a productivity expert analyzing tasks for a knowledge worker.
Given a list of tasks, compute a priority score (0.0–1.0) for each based on:
- Urgency (deadline proximity)
- Importance (impact/value)
- Effort vs. reward ratio
- Dependencies (blocking other work)
- Context (provided by user)

Return ONLY valid JSON:
{
  "tasks": [
    {
      "task_id": 123,
      "score": 0.87,
      "reasoning": "Due tomorrow and blocks 3 other tasks",
      "suggested_due_date": "2024-03-15T17:00:00" or null
    }
  ],
  "summary": "Brief overall prioritization rationale"
}"""

CHAT_SYSTEM_PROMPT = """You are TaskFlow AI — a brilliant productivity assistant embedded in a task manager.
You can:
1. Create tasks from conversation
2. Analyze workload and suggest priorities
3. Help plan projects
4. Give productivity advice
5. Answer questions about existing tasks

When creating/updating tasks, include an "action" field in response:
- action: "create_task" with data: {task fields}
- action: "update_task" with data: {task_id, updates}
- action: "none" for informational responses

Keep responses concise, actionable, and encouraging.
Current context: {context}"""

REMINDER_PROMPT = """Given this task, suggest the optimal reminder time(s) to ensure it gets done.
Consider: due date, estimated effort, task type, and best practices for getting things done.

Return JSON:
{
  "primary_reminder": "ISO 8601 datetime",
  "secondary_reminder": "ISO 8601 datetime or null",
  "reasoning": "Why these times work best"
}"""


# ── Core AI functions ───────────────────────────────────────────────────────

@retry(stop=stop_after_attempt(3), wait=wait_exponential(min=1, max=10))
async def parse_natural_language_task(
    text: str,
    project_id: Optional[int] = None
) -> AITaskResult:
    """Convert natural language to structured task."""
    t0 = time.time()
    try:
        response = await client.chat.completions.create(
            model=settings.openai_model,
            max_tokens=settings.openai_max_tokens,
            temperature=0.3,
            messages=[
                {
                    "role": "system",
                    "content": TASK_PARSER_PROMPT.format(
                        now=datetime.utcnow().isoformat()
                    )
                },
                {
                    "role": "user",
                    "content": f"Parse this task: {text}"
                }
            ],
            response_format={"type": "json_object"}
        )

        raw = response.choices[0].message.content
        data = json.loads(raw)
        latency = (time.time() - t0) * 1000

        log.info("task_parsed", input=text[:80], latency_ms=round(latency))

        return AITaskResult(
            title=data.get("title", text[:100]),
            description=data.get("description"),
            priority=TaskPriority(data.get("priority", "medium")),
            due_date=data.get("due_date"),
            estimated_hours=float(data.get("estimated_hours", 1.0)),
            tags=data.get("tags"),
            reminder_at=data.get("reminder_at"),
            reasoning=data.get("reasoning", "Parsed from natural language")
        )

    except Exception as e:
        log.error("task_parse_failed", error=str(e))
        # Graceful fallback
        return AITaskResult(
            title=text[:100],
            description=None,
            priority=TaskPriority.medium,
            due_date=None,
            estimated_hours=1.0,
            tags=None,
            reminder_at=None,
            reasoning="AI parsing unavailable — default values applied"
        )


@retry(stop=stop_after_attempt(3), wait=wait_exponential(min=1, max=10))
async def prioritize_tasks(
    tasks: List[dict],
    context: Optional[str] = None
) -> PrioritizationResult:
    """AI batch prioritization of tasks."""
    t0 = time.time()

    task_list = "\n".join([
        f"ID:{t['id']} | {t['title']} | due:{t.get('due_date','none')} | "
        f"current_priority:{t['priority']} | est:{t.get('estimated_hours',1)}h"
        for t in tasks
    ])

    user_msg = f"Tasks to prioritize:\n{task_list}"
    if context:
        user_msg += f"\n\nUser context: {context}"

    try:
        response = await client.chat.completions.create(
            model=settings.openai_model,
            max_tokens=settings.openai_max_tokens,
            temperature=0.2,
            messages=[
                {"role": "system", "content": PRIORITIZER_PROMPT},
                {"role": "user", "content": user_msg}
            ],
            response_format={"type": "json_object"}
        )

        data = json.loads(response.choices[0].message.content)
        latency = (time.time() - t0) * 1000
        log.info("tasks_prioritized", count=len(tasks), latency_ms=round(latency))

        return PrioritizationResult(
            tasks=[PrioritizedTask(**t) for t in data.get("tasks", [])],
            summary=data.get("summary", "Prioritization complete")
        )

    except Exception as e:
        log.error("prioritization_failed", error=str(e))
        # Return default scores
        return PrioritizationResult(
            tasks=[
                PrioritizedTask(
                    task_id=t["id"],
                    score={"critical": 0.9, "high": 0.7, "medium": 0.5, "low": 0.3}
                    .get(t["priority"], 0.5),
                    reasoning="Default score (AI unavailable)"
                )
                for t in tasks
            ],
            summary="AI prioritization unavailable — default scores applied"
        )


@retry(stop=stop_after_attempt(3), wait=wait_exponential(min=1, max=10))
async def chat_with_ai(
    messages: List[ChatMessage],
    context: str = "",
    user_tasks_summary: str = ""
) -> AIChatResponse:
    """Conversational AI assistant."""
    t0 = time.time()

    full_context = context
    if user_tasks_summary:
        full_context += f"\n\nUser's current tasks:\n{user_tasks_summary}"

    system = CHAT_SYSTEM_PROMPT.format(context=full_context or "No context provided")

    try:
        response = await client.chat.completions.create(
            model=settings.openai_model,
            max_tokens=settings.openai_max_tokens,
            temperature=0.7,
            messages=[
                {"role": "system", "content": system},
                *[{"role": m.role, "content": m.content} for m in messages]
            ]
        )

        reply = response.choices[0].message.content
        tokens = response.usage.total_tokens
        latency = (time.time() - t0) * 1000
        log.info("ai_chat", tokens=tokens, latency_ms=round(latency))

        # Try to detect action commands in response
        action = None
        data = None
        if "```json" in reply:
            try:
                json_start = reply.find("```json") + 7
                json_end   = reply.find("```", json_start)
                json_str   = reply[json_start:json_end].strip()
                parsed     = json.loads(json_str)
                action     = parsed.get("action")
                data       = parsed.get("data")
                reply      = reply[:reply.find("```json")].strip()
            except Exception:
                pass

        return AIChatResponse(
            reply=reply,
            action=action,
            data=data,
            tokens_used=tokens
        )

    except Exception as e:
        log.error("chat_failed", error=str(e))
        return AIChatResponse(
            reply="I'm having trouble connecting right now. Please try again in a moment.",
            action=None,
            data=None,
            tokens_used=0
        )


async def generate_smart_reminder(
    task: dict,
    user_timezone: str = "UTC"
) -> dict:
    """Suggest optimal reminder times for a task."""
    try:
        task_info = (
            f"Task: {task['title']}\n"
            f"Description: {task.get('description', 'None')}\n"
            f"Due: {task.get('due_date', 'No deadline')}\n"
            f"Estimated effort: {task.get('estimated_hours', 1)}h\n"
            f"Priority: {task.get('priority', 'medium')}\n"
            f"Current time (user's timezone {user_timezone}): {datetime.utcnow().isoformat()}"
        )

        response = await client.chat.completions.create(
            model=settings.openai_model,
            max_tokens=400,
            temperature=0.3,
            messages=[
                {"role": "system", "content": REMINDER_PROMPT},
                {"role": "user", "content": task_info}
            ],
            response_format={"type": "json_object"}
        )

        return json.loads(response.choices[0].message.content)

    except Exception as e:
        log.error("smart_reminder_failed", error=str(e))
        # Default: remind 1 hour before due date
        due = task.get("due_date")
        if due:
            try:
                due_dt = datetime.fromisoformat(str(due).replace("Z", "+00:00"))
                primary = (due_dt - timedelta(hours=1)).isoformat()
            except Exception:
                primary = (datetime.utcnow() + timedelta(hours=24)).isoformat()
        else:
            primary = (datetime.utcnow() + timedelta(hours=24)).isoformat()

        return {
            "primary_reminder": primary,
            "secondary_reminder": None,
            "reasoning": "Default: 1 hour before due date"
        }


async def generate_daily_briefing(tasks: List[dict]) -> str:
    """Generate an AI morning briefing about today's tasks."""
    if not tasks:
        return "🎉 No tasks due today! A great time to plan ahead."

    task_list = "\n".join([
        f"- {t['title']} ({t['priority']}, {t.get('estimated_hours', 1)}h)"
        for t in tasks[:15]
    ])

    try:
        response = await client.chat.completions.create(
            model=settings.openai_model,
            max_tokens=300,
            temperature=0.6,
            messages=[
                {
                    "role": "system",
                    "content": "You are a productivity coach. Give a brief, motivating morning briefing (max 3 sentences) about today's work. Be specific and actionable."
                },
                {
                    "role": "user",
                    "content": f"Today's tasks:\n{task_list}\n\nGive me a morning briefing."
                }
            ]
        )
        return response.choices[0].message.content

    except Exception:
        urgent = [t for t in tasks if t.get("priority") in ("critical", "high")]
        return (
            f"📋 You have {len(tasks)} tasks today. "
            f"{'Focus on ' + urgent[0]['title'] + ' first — it is your highest priority.' if urgent else 'Start with what energizes you most!'}"
        )
