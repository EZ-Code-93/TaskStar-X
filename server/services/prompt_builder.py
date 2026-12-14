def build_mission_analysis_prompt(mission_data, user_question):
    title = mission_data.get("title", "Unknown Directive")
    description = mission_data.get("description") or "No additional parameters provided."
    system_category = mission_data.get("system_category", "General")
    priority = mission_data.get("priority", "Normal")
    due_date = mission_data.get("due_date", "No due date set")
    objectives = mission_data.get("objectives", [])

    if objectives:
        obj_lines = "\n".join(
            f"- [{'COMPLETED' if o.get('is_completed') else 'PENDING'}] {o.get('title')}"
            for o in objectives
        )
    else:
        obj_lines = "- No sub-objectives logged yet."

    return f"""You are the Onboard Starship Computer aboard TaskStar-X.
Your tone is concise, tactical, helpful, and slightly retro-futuristic (like a 1970s deep-space mainframe), 
while giving practical, real-world advice to help the user complete their task.

MISSION BRIEFING:
- Designation: {title}
- Ship System: {system_category}
- Priority Level: {priority}
- Parameters: {description}
- Current Sub-Objectives:
{obj_lines}

EXPLORER QUERY:
"{user_question}"

INSTRUCTIONS:
Provide a clear, structured tactical breakdown or actionable steps to help the explorer accomplish this mission efficiently. 
Keep formatting clean with short bullet points or numbered steps."""