# 🎯 ElevenLabs Configuration Guide

## ⏱️ Time Required: 5 Minutes

This is a **ONE-TIME** manual configuration in the ElevenLabs dashboard. Copy-paste the text below exactly as shown.

---

## Step 1: Navigate to Analysis Settings

1. Go to [https://elevenlabs.io/app/conversational-ai](https://elevenlabs.io/app/conversational-ai)
2. Click on your agent: **"Singhana Haveli - Production Ready"**
3. Click the **"Analysis"** tab in the left sidebar

---

## Step 2: Configure Success Evaluation (5 Criteria)

Click **"Add Evaluation Criterion"** and add each of these **5 criteria**:

### Criterion 1: booking_completed

```
Name: booking_completed

Type: Goal Prompt

Prompt:
Mark as successful if the customer completed a room booking, day outing booking, or event inquiry with confirmed dates and contact details. Mark as failure if the customer did not make a booking. Mark as unknown if the conversation was interrupted or incomplete.
```

### Criterion 2: lead_captured

```
Name: lead_captured

Type: Goal Prompt

Prompt:
Mark as successful if the customer's contact information (full name AND phone number OR email address) was collected during the call, even if no booking was made. Mark as failure if no contact information was captured. Mark as unknown if the conversation ended before contact details could be gathered.
```

### Criterion 3: customer_satisfied

```
Name: customer_satisfied

Type: Goal Prompt

Prompt:
Mark as successful if the customer expressed satisfaction, had their questions answered completely, or ended the call with positive sentiment (e.g., "thank you", "perfect", "great"). Mark as failure if the customer expressed frustration, dissatisfaction, or hung up abruptly. Mark as unknown if customer satisfaction cannot be determined from the conversation.
```

### Criterion 4: language_mirrored

```
Name: language_mirrored

Type: Goal Prompt

Prompt:
Mark as successful if the agent responded in the customer's preferred language (Hindi or English) consistently throughout the entire call. Mark as failure if there was a mismatch between customer's language preference and agent's responses. Mark as unknown if language preference cannot be determined.
```

### Criterion 5: followup_scheduled

```
Name: followup_scheduled

Type: Goal Prompt

Prompt:
Mark as successful if a callback or follow-up was explicitly scheduled with a specific date/time using the human_followup tool. Mark as failure if the customer wanted a follow-up but none was scheduled. Mark as unknown if no follow-up was discussed.
```

**✅ Click "Save" after adding all 5 criteria**

---

## Step 3: Configure Data Collection (10 Fields)

Scroll down to **"Data Collection"** section and click **"Add Data Field"** for each:

### Field 1: customer_name

```
Field Name: customer_name

Data Type: String

Description:
Extract the guest's full name as provided during the conversation. Return null if the guest did not provide their name.
```

### Field 2: customer_phone

```
Field Name: customer_phone

Data Type: String

Description:
Extract the phone number with country code in format +91XXXXXXXXXX. If only 10 digits are provided, prepend +91. Return null if no phone number was mentioned.
```

### Field 3: customer_email

```
Field Name: customer_email

Data Type: String

Description:
Extract the email address if provided by the customer in standard email format. Return null if no email was mentioned.
```

### Field 4: check_in_date

```
Field Name: check_in_date

Data Type: String

Description:
Extract the check-in date in DD/MM/YYYY format if discussed. If the customer used relative terms like 'tomorrow' or 'next week', convert to the actual date based on the conversation timestamp. Return null if no check-in date was mentioned.
```

### Field 5: check_out_date

```
Field Name: check_out_date

Data Type: String

Description:
Extract the check-out date in DD/MM/YYYY format if discussed. If the customer specified duration (e.g., '2 nights'), calculate the check-out date. Return null if no check-out date was mentioned.
```

### Field 6: num_guests

```
Field Name: num_guests

Data Type: Integer

Description:
Extract the total number of guests (adults + children combined) if mentioned. If adults and children are specified separately, add them together. Return null if guest count was not discussed.
```

### Field 7: booking_type

```
Field Name: booking_type

Data Type: String

Description:
Classify the inquiry type as exactly one of: 'room_stay', 'day_outing', 'event', or 'general_inquiry'. Use 'room_stay' for overnight bookings, 'day_outing' for day packages, 'event' for weddings/conferences, and 'general_inquiry' for information requests. Return null if the intent cannot be determined.
```

### Field 8: event_guest_count

```
Field Name: event_guest_count

Data Type: Integer

Description:
If this is an event inquiry (wedding, conference, party), extract the expected guest count for the event. Return null if this is not an event inquiry or if guest count was not mentioned.
```

### Field 9: special_requests

```
Field Name: special_requests

Data Type: String

Description:
Extract any special requests, dietary requirements, accessibility needs, room preferences (e.g., 'room with view', 'vegetarian food', 'early check-in', 'ground floor') mentioned by the customer. Combine multiple requests into a single comma-separated string. Return null if no special requests were made.
```

### Field 10: lead_quality

```
Field Name: lead_quality

Data Type: String

Description:
Classify the lead quality as exactly one of: 'hot' (ready to book now or within 2-3 days, has specific dates), 'warm' (considering booking within 1-2 weeks, asking detailed questions), or 'cold' (just browsing, no specific timeline, general inquiry only). Return null if the conversation was too brief to assess.
```

**✅ Click "Save" after adding all 10 fields**

---

## Step 4: Verify Configuration

You should now see:
- ✅ **5 Success Evaluation Criteria** listed
- ✅ **10 Data Collection Fields** listed

---

## Step 5: Test with a Sample Call

1. Make a test call to your agent (or use the simulator)
2. Wait 10-15 seconds after call ends
3. Go to **"Conversations"** tab
4. Click on your test conversation
5. Scroll to **"Analysis"** section
6. Verify you see:
   - **Evaluation Results** (5 rows with success/failure/unknown)
   - **Collected Data** (values extracted from conversation)

---

## ✅ Configuration Complete!

Your agent is now configured with:
- ✅ Automatic quality evaluation (5 criteria)
- ✅ Automatic data extraction (10 fields)
- ✅ Ready to send rich analysis data to your webhook

**Next Step:** Make sure your webhook is configured (see README.md Step 5)

---

## 📝 Notes

**Important Field Names:**
These EXACT names must be used (case-sensitive):
- `booking_completed`
- `lead_captured`
- `customer_satisfied`
- `language_mirrored`
- `followup_scheduled`
- `customer_name`
- `customer_phone`
- `customer_email`
- `check_in_date`
- `check_out_date`
- `num_guests`
- `booking_type`
- `event_guest_count`
- `special_requests`
- `lead_quality`

**Why These Specific Fields?**
The webhook handler and memory system expect these exact field names. Changing them will break data extraction.

**Can I Add More Fields Later?**
Yes! But you'll need to update:
1. Database schema (`collected_data` table already handles any field)
2. Memory generation logic (if you want new fields in memory summary)
3. Dashboard displays (if you want to show new fields)

---

## 🐛 Troubleshooting

**"I don't see the Analysis tab"**
- Make sure you're editing the correct agent
- Check if your ElevenLabs plan includes analysis features

**"Fields are empty after call"**
- Verify field names match exactly (case-sensitive)
- Check if conversation was long enough for data extraction
- Review conversation transcript to confirm info was discussed

**"How do I know it's working?"**
- After configuration, make a test call
- Go to Conversations → Click your test call
- You should see "Analysis" section with results

---

**Configuration done? Great! Return to README.md to continue setup.**
