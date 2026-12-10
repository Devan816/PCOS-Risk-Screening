import { jsPDF } from 'jspdf';

export const generatePdfReport = (screeningData = {}, resultData = {}) => {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const primaryColor = [126, 34, 206]; // #7e22ce Muted Violet
  const secondaryColor = [219, 39, 119]; // #db2777 Rose Pink
  const textColor = [30, 41, 59]; // Slate 800
  const mutedTextColor = [100, 116, 139]; // Slate 500
  const lightBg = [248, 245, 255]; // Soft lavender

  let y = 15;
  let pageNumber = 1;

  const addFooter = (currPage) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...mutedTextColor);
    doc.text(
      'PCOSense AI — Dept. of Computer Science & Engineering, Government Engineering College, Hassan (2026-27)',
      14,
      288
    );
    doc.text(`Page ${currPage}`, 185, 288);
  };

  const checkPageBreak = (neededHeight) => {
    if (y + neededHeight > 275) {
      addFooter(pageNumber);
      doc.addPage();
      pageNumber++;
      y = 15;
      // Mini Header on subsequent pages
      doc.setFillColor(...lightBg);
      doc.roundedRect(14, y, 182, 12, 2, 2, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...primaryColor);
      doc.text('PCOSense AI — Symptom Risk Screening Summary (Cont.)', 20, y + 8);
      y += 18;
    }
  };

  // Header Bar
  doc.setFillColor(...lightBg);
  doc.roundedRect(14, y, 182, 28, 3, 3, 'F');
  
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(...primaryColor);
  doc.text('PCOSense AI', 20, y + 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...mutedTextColor);
  doc.text('AI-Based PCOS Symptoms Risk Screening & Analysis', 20, y + 17);
  doc.text('GEC Hassan — Dept. of Computer Science & Engineering (2026-27)', 20, y + 22);

  // Session ID badge on top right
  const sessionId = screeningData.session_id || 'PCOS-ANON';
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...primaryColor);
  doc.text(`Session: ${sessionId}`, 145, y + 11);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...mutedTextColor);
  const dateStr = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  doc.text(`Date: ${dateStr}`, 145, y + 17);

  y += 34;

  // Medical Disclaimer Banner
  doc.setDrawColor(244, 114, 182);
  doc.setFillColor(253, 242, 248);
  doc.roundedRect(14, y, 182, 16, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(190, 24, 93);
  doc.text('IMPORTANT MEDICAL NOTICE:', 18, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  const disclaimerText = 'This document is a preliminary symptom-based screening summary and does NOT provide a medical diagnosis. ' +
    'Please present this report to a qualified healthcare provider (Gynecologist or Endocrinologist) for clinical evaluation under the Rotterdam Criteria.';
  doc.text(doc.splitTextToSize(disclaimerText, 174), 18, y + 11);

  y += 22;

  // Screening Result Card
  const riskCategory = resultData.risk_category || 'Low Risk';
  const riskScore = Math.round((resultData.risk_score || 0) * 100);

  let badgeColor = [16, 185, 129]; // emerald
  if (riskCategory === 'Moderate Risk') badgeColor = [245, 158, 11]; // amber
  if (riskCategory === 'Higher Risk') badgeColor = [219, 39, 119]; // rose / violet

  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(14, y, 182, 30, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...textColor);
  doc.text('Preliminary Screening Result', 20, y + 9);

  // Category Badge
  doc.setFillColor(...badgeColor);
  doc.roundedRect(20, y + 13, 52, 11, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(255, 255, 255);
  doc.text(riskCategory, 25, y + 20.5);

  // Score Metric
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...mutedTextColor);
  doc.text('Calibrated Risk Index:', 80, y + 17);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(...primaryColor);
  doc.text(`${riskScore}%`, 122, y + 17);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...mutedTextColor);
  doc.text(`Model: ${resultData.model_name || 'Logistic Regression (Demonstration)'}`, 80, y + 23);

  y += 36;

  // Basic & Menstrual Profile Summary (2 Columns)
  checkPageBreak(45);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...textColor);
  doc.text('Patient Profile & Menstrual History', 14, y);
  y += 5;

  doc.setDrawColor(241, 245, 249);
  doc.setFillColor(250, 250, 252);
  doc.roundedRect(14, y, 88, 38, 2, 2, 'FD');
  doc.roundedRect(108, y, 88, 38, 2, 2, 'FD');

  // Col 1: Basic
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...primaryColor);
  doc.text('Basic Health Metrics', 18, y + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...textColor);
  doc.text(`Age: ${screeningData.age || 'N/A'} years`, 18, y + 14);
  doc.text(`Height: ${screeningData.height_cm || 'N/A'} cm | Weight: ${screeningData.weight_kg || 'N/A'} kg`, 18, y + 20);
  const bmiVal = screeningData.bmi || 'N/A';
  const bmiCat = screeningData.bmi_info?.category || (screeningData.bmi_category || 'Standard');
  doc.text(`BMI: ${bmiVal} (${bmiCat})`, 18, y + 26);
  doc.text(`Family History of PCOS: ${screeningData.family_history || 'Unknown'}`, 18, y + 32);

  // Col 2: Menstrual
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...secondaryColor);
  doc.text('Menstrual Characteristics', 112, y + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...textColor);
  doc.text(`Cycle Regularity: ${screeningData.cycle_regularity || 'N/A'}`, 112, y + 14);
  doc.text(`Average Cycle Length: ${screeningData.cycle_length || 28} days`, 112, y + 20);
  doc.text(`Period Duration: ${screeningData.period_duration || 5} days`, 112, y + 26);
  doc.text(`Missed Periods Frequency: ${screeningData.missed_periods || 'Never'}`, 112, y + 32);

  y += 44;

  // Selected Symptoms
  checkPageBreak(25);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...textColor);
  doc.text('Reported Symptoms', 14, y);
  y += 5;

  const symptoms = screeningData.symptoms || [];
  if (symptoms.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...mutedTextColor);
    doc.text('No active cutaneous or metabolic symptoms reported.', 16, y + 4);
    y += 8;
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...textColor);
    let symLine = '';
    symptoms.forEach((sym, idx) => {
      symLine += `• ${sym}   `;
      if ((idx + 1) % 2 === 0 || idx === symptoms.length - 1) {
        doc.text(symLine, 16, y + 4);
        y += 6;
        symLine = '';
      }
    });
  }

  y += 4;

  // Key Contributing Factors
  checkPageBreak(40);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...textColor);
  doc.text('Key Risk Contributing Factors (Model Explanation)', 14, y);
  y += 5;

  const factors = resultData.contributing_factors || [];
  if (factors.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(...mutedTextColor);
    doc.text('No elevated clinical risk factors identified in this screening.', 16, y + 4);
    y += 8;
  } else {
    factors.slice(0, 4).forEach((factor) => {
      checkPageBreak(16);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...textColor);
      doc.text(`• ${factor.factor} [${factor.direction || 'Factor'}]`, 16, y + 4);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...mutedTextColor);
      const expLines = doc.splitTextToSize(factor.explanation || '', 175);
      doc.text(expLines, 20, y + 8);
      y += 8 + (expLines.length * 3.5);
    });
  }

  y += 4;

  // Health Recommendations
  checkPageBreak(35);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...textColor);
  doc.text('Recommended Next Steps & Clinical Questions', 14, y);
  y += 5;

  const recs = resultData.recommendations || [];
  recs.slice(0, 4).forEach((rec) => {
    checkPageBreak(12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...textColor);
    const recLines = doc.splitTextToSize(`✓  ${rec}`, 176);
    doc.text(recLines, 16, y + 4);
    y += 4 + (recLines.length * 3.2);
  });

  // Add final page footer
  addFooter(pageNumber);

  // Save PDF
  doc.save(`PCOSense_Screening_Report_${sessionId}.pdf`);
};
