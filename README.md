# Shift Automation System

## Overview

The Shift Automation System is a custom workflow automation platform developed to digitize restaurant leadership operations. The application replaces manual paper-based shift reports with a centralized solution for documenting performance, evaluating stations, tracking accountability, and automatically communicating results through Slack.

---

## Features

- Digital shift reports
- Station evaluation forms
- Automated Slack notifications
- Threaded station reports
- Photo documentation
- Cleaning verification
- Performance tracking
- Leadership dashboards
- Role-based permissions
- Google Sheets integration

---

## Technology Stack

- AppSheet
- Google Apps Script
- Google Sheets
- Slack API
- JSON
- Workflow Automation

---

## Architecture

The Shift Automation System uses an event-driven workflow connecting AppSheet, Google Sheets, Google Apps Script, and Slack.

```mermaid
flowchart TD
    A[Team Member / Shift Lead] --> B[AppSheet Forms]
    B --> C[Google Sheets Database]
    C --> D[Google Apps Script]
    D --> E[Slack API]
    E --> F[Main Shift Report]
    E --> G[Threaded Station Reports]
    E --> H[Photo Documentation]
```

### Workflow

1. Team members and shift leads submit reports through AppSheet forms.
2. AppSheet stores report data, station checks, grades, and photos in Google Sheets.
3. Google Apps Script processes the submitted data.
4. The script formats the information into structured Slack messages.
5. Slack receives a main shift report with threaded station evaluations and photo documentation.

This workflow replaced manual paper-based reporting with a centralized digital process that improved visibility, accountability, and leadership communication.

---

## User Interface

### AppSheet Workflow

The application guides users through every stage of the reporting process—from creating the master shift report, to completing station evaluations, reviewing performance, and assigning final grades. Built-in validation ensures all required information is submitted before the report is finalized.

> Employee names have been intentionally blurred for privacy.

<p align="center">
  <img src="images/appsheet-workflow.png" width="900">
</p>

### Slack Workflow

The system automatically generates a structured Slack report after a shift is submitted. The report includes shift details, performance metrics, completion checks, team member recognition, coaching notes, station evaluations, grades, and photo documentation.

Employee names have been intentionally blurred for privacy.

<p align="center">
  <img src="images/slack-workflow.png" width="900">
</p>

---

## Challenges Solved

- Prevented duplicate Slack notifications
- Implemented role-based permissions
- Automated threaded Slack messages
- Processed image uploads automatically
- Designed dynamic reporting workflows

---

## Lessons Learned

- Designed an automation workflow for real operational users
- Modeled related data across shift reports, station checks, grades, and photos
- Integrated AppSheet, Google Sheets, Google Apps Script, and Slack
- Debugged duplicate webhook submissions and timing issues
- Improved reporting visibility through structured Slack messages and threaded station updates

---

## Future Improvements

- AI-generated shift summaries
- Analytics dashboard for shift and station trends
- Mobile push notifications
- More advanced role-based permissions
- Database migration from Google Sheets to a dedicated backend
