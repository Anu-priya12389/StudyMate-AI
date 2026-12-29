import * as pdfjsLib from "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.min.mjs";

pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs";


// ==========================================
// FORMAT AI SUMMARY
// ==========================================
function formatAISummary(text) {
    text = String(text || "").replace(/\r\n/g, "\n");

    // Escape HTML for safety
    text = text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

    const lines = text.split("\n");
    let html = "";
    let inBulletList = false;
    let inNumberedList = false;

    function closeLists() {
        if (inBulletList) {
            html += "</ul>";
            inBulletList = false;
        }

        if (inNumberedList) {
            html += "</ol>";
            inNumberedList = false;
        }
    }

    lines.forEach(function (rawLine) {
        const line = rawLine.trim();

        if (!line) return;

        if (line === "---") {
            closeLists();
            html += "<hr>";
            return;
        }

        // Markdown headings
        const headingMatch = line.match(/^#{1,6}\s+(.+)$/);

        if (headingMatch) {
            closeLists();
            html += `<h5 class="summary-heading">${headingMatch[1]}</h5>`;
            return;
        }

        // Numbered list items: 1. Item
const numberedMatch = line.match(/^\d+\.\s+(.+)$/);
        if (numberedMatch) {
            if (!inNumberedList) {
                closeLists();
                html += "<ol>";
                inNumberedList = true;
            }

            html += `<li>${numberedMatch[1]}</li>`;
            return;
        }

        // Bullet list items: - Item or * Item
        const bulletMatch = line.match(/^[-*]\s+(.+)$/);

        if (bulletMatch) {
            if (!inBulletList) {
                closeLists();
                html += "<ul>";
                inBulletList = true;
            }

            html += `<li>${bulletMatch[1]}</li>`;
            return;
        }

        closeLists();
        html += `<p>${line}</p>`;
    });

    closeLists();

    // Bold formatting: **text**
    html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    // Inline code formatting: `code`
    html = html.replace(/`([^`]+)`/g, "<code>$1</code>");

    return html;
}



// ==========================================
// LOAD DASHBOARD
// ==========================================


async function loadDashboard() {
    const {
        data: { user },
        error: userError
    } = await supabaseClient.auth.getUser();

    if (userError || !user) {
        window.location.href = "login.html";
        return;
    }

    const { data: profile, error: profileError } = await supabaseClient
        .from("profiles")
        .select("name, email")
        .eq("id", user.id)
        .single();

    if (profileError) {
        console.error("Profile Error:", profileError);
        return;
    }

    // Display welcome message
    document.getElementById("welcomeMessage").textContent =
        "Welcome, " + profile.name + " 👋";

    // Display email
    document.getElementById("studentEmail").textContent =
        profile.email;

    // Display logged-in student's name in top-right corner
    const profileName = profile.name || "Student";

    document.getElementById("profileName").textContent =
        profileName;

    // Display first letter of student's name
    document.getElementById("profileAvatar").textContent =
        profileName.trim().charAt(0).toUpperCase();
}

loadDashboard();




// ==========================================
// LOGOUT
// ==========================================

const logoutButton = document.getElementById("logoutButton");

logoutButton.addEventListener("click", async function () {

    const confirmLogout = confirm(
        "Are you sure you want to logout from StudyMate AI?"
    );

    if (!confirmLogout) {
        return;
    }

    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        alert("Logout Error: " + error.message);
        return;
    }

    window.location.href = "index.html";
});



// ==========================================
// ADD SUBJECT
// ==========================================

async function addSubject(subjectName) {
    const {
        data: { user }
    } = await supabaseClient.auth.getUser();

    if (!user) {
        alert("Please login first.");
        return false;
    }

    const { data, error } = await supabaseClient
        .from("subjects")
        .insert([
            {
                user_id: user.id,
                subject_name: subjectName
            }
        ])
        .select();

    if (error) {
        console.error("Subject Error:", error);
        alert("Error adding subject: " + error.message);
        return false;
    }

    console.log("Subject added:", data);
    alert("Subject added successfully!");

    return true;
}

const addSubjectButton = document.getElementById("addSubjectButton");
const subjectInput = document.getElementById("subjectInput");
const subjectList = document.getElementById("subjectList");

addSubjectButton.addEventListener("click", async function () {
    const subjectName = subjectInput.value.trim();

    if (subjectName === "") {
        alert("Please enter a subject name.");
        return;
    }

    const added = await addSubject(subjectName);

    if (!added) {
        return;
    }

    subjectInput.value = "";

    // Refresh subject list, count and upload dropdown
    await loadSubjects();
    await loadSubjectCount();
    await loadSubjectOptions();
});


// ==========================================
// LOAD SUBJECTS WITH EDIT AND DELETE
// ==========================================

async function loadSubjects() {
    const {
        data: { user }
    } = await supabaseClient.auth.getUser();

    if (!user) return;

    const { data, error } = await supabaseClient
        .from("subjects")
        .select("id, subject_name")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true });

    if (error) {
        console.error("Error loading subjects:", error);
        return;
    }

    subjectList.innerHTML = "";

    if (!data || data.length === 0) {
        subjectList.innerHTML =
            '<li class="list-group-item text-muted">No subjects added yet.</li>';
        return;
    }

    data.forEach(function (subject) {
        const li = document.createElement("li");

        li.className =
            "list-group-item d-flex justify-content-between align-items-center";

        const subjectName = document.createElement("span");
        subjectName.textContent = "📚 " + subject.subject_name;

        const buttonContainer = document.createElement("div");
        buttonContainer.className = "d-flex gap-2";

        // Edit button
        const editButton = document.createElement("button");
        editButton.className = "btn btn-warning btn-sm";
        editButton.textContent = "✏️ Edit";

        editButton.addEventListener("click", function () {
            editSubject(subject.id, subject.subject_name);
        });

        // Delete button
        const deleteButton = document.createElement("button");
        deleteButton.className = "btn btn-danger btn-sm";
        deleteButton.textContent = "🗑️ Delete";

        deleteButton.addEventListener("click", function () {
            deleteSubject(subject.id, subject.subject_name);
        });

        buttonContainer.appendChild(editButton);
        buttonContainer.appendChild(deleteButton);

        li.appendChild(subjectName);
        li.appendChild(buttonContainer);

        subjectList.appendChild(li);
    });
}

loadSubjects();


// ==========================================
// EDIT SUBJECT
// ==========================================

async function editSubject(subjectId, oldSubjectName) {
    const newSubjectName = prompt(
        "Enter the new subject name:",
        oldSubjectName
    );

    if (newSubjectName === null) return;

    const trimmedName = newSubjectName.trim();

    if (trimmedName === "") {
        alert("Subject name cannot be empty.");
        return;
    }

    if (trimmedName === oldSubjectName) {
        alert("No changes made.");
        return;
    }

    const {
        data: { user }
    } = await supabaseClient.auth.getUser();

    if (!user) {
        alert("Please login first.");
        return;
    }

    const { error } = await supabaseClient
        .from("subjects")
        .update({
            subject_name: trimmedName
        })
        .eq("id", subjectId)
        .eq("user_id", user.id);

    if (error) {
        console.error("Edit Subject Error:", error);
        alert("Could not update subject: " + error.message);
        return;
    }

    alert("Subject updated successfully!");

    await loadSubjects();
    await loadSubjectCount();
    await loadSubjectOptions();
}


// ==========================================
// DELETE SUBJECT
// ==========================================

async function deleteSubject(subjectId, subjectName) {
    const confirmed = confirm(
        'Are you sure you want to delete "' + subjectName + '"?'
    );

    if (!confirmed) return;

    const {
        data: { user }
    } = await supabaseClient.auth.getUser();

    if (!user) {
        alert("Please login first.");
        return;
    }

    // Check whether the subject has study materials
    const { count, error: checkError } = await supabaseClient
        .from("study_materials")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("subject_id", subjectId);

    if (checkError) {
        console.error("Error checking study materials:", checkError);
        alert("Could not check study materials. Please try again.");
        return;
    }

    if (count > 0) {
        alert(
            "This subject has " + count +
            " study material(s). Please manage those materials before deleting this subject."
        );
        return;
    }

    const { error } = await supabaseClient
        .from("subjects")
        .delete()
        .eq("id", subjectId)
        .eq("user_id", user.id);

    if (error) {
        console.error("Delete Subject Error:", error);
        alert("Could not delete subject: " + error.message);
        return;
    }

    alert("Subject deleted successfully!");

    await loadSubjects();
    await loadSubjectCount();
    await loadSubjectOptions();
}


// ==========================================
// LOAD SUBJECT COUNT
// ==========================================

async function loadSubjectCount() {
    const {
        data: { user }
    } = await supabaseClient.auth.getUser();

    if (!user) return;

    const { count, error } = await supabaseClient
        .from("subjects")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id);

    if (error) {
        console.error("Error counting subjects:", error);
        return;
    }

    document.getElementById("subjectCount").textContent = count ?? 0;
}

loadSubjectCount();


// ==========================================
// LOAD SUBJECT OPTIONS FOR UPLOAD
// ==========================================

async function loadSubjectOptions() {
    const {
        data: { user }
    } = await supabaseClient.auth.getUser();

    if (!user) return;

    const { data, error } = await supabaseClient
        .from("subjects")
        .select("id, subject_name")
        .eq("user_id", user.id)
        .order("subject_name");

    if (error) {
        console.error("Error loading subject options:", error);
        return;
    }

    const materialSubject = document.getElementById("materialSubject");

    materialSubject.innerHTML =
        '<option value="">Select a subject</option>';

    data.forEach(function (subject) {
        const option = document.createElement("option");

        option.value = subject.id;
        option.textContent = subject.subject_name;

        materialSubject.appendChild(option);
    });
}

loadSubjectOptions();
// ==========================================
// UPLOAD STUDY MATERIAL
// ==========================================

async function uploadStudyMaterial() {
    const {
        data: { user }
    } = await supabaseClient.auth.getUser();

    if (!user) {
        alert("Please login first.");
        return;
    }

    const subjectId = document.getElementById("materialSubject").value;
    const title = document.getElementById("materialTitle").value.trim();
    const file = document.getElementById("materialFile").files[0];
    const status = document.getElementById("uploadStatus");

    if (!subjectId) {
        alert("Please select a subject.");
        return;
    }

    if (!title) {
        alert("Please enter a material title.");
        return;
    }

    if (!file) {
        alert("Please select a file.");
        return;
    }
    // Validate PDF file format
    if (
        file.type !== "application/pdf" &&
        !file.name.toLowerCase().endsWith(".pdf")
    ) {
        status.textContent = "Invalid file format. Please select a PDF file only.";
        status.style.color = "red";
        setTimeout(() => {
        status.textContent = "";
        status.style.color = "";
        }, 3000);

        alert("Only PDF files are supported. Please select a PDF document.");

        document.getElementById("materialFile").value = "";
        return;
    }

    status.textContent = "Uploading...";

    const filePath = user.id + "/" + Date.now() + "_" + file.name;

    // Upload file to Supabase Storage
    const { error: uploadError } = await supabaseClient
        .storage
        .from("study_materials")
        .upload(filePath, file);

    if (uploadError) {
        console.error("Upload Error:", uploadError);
        status.textContent = "Upload failed.";
        alert("Upload Error: " + uploadError.message);
        return;
    }

    // Save file details in database
    const { error: databaseError } = await supabaseClient
        .from("study_materials")
        .insert([
            {
                user_id: user.id,
                subject_id: subjectId,
                title: title,
                file_name: file.name,
                file_url: filePath
            }
        ]);

    if (databaseError) {
        console.error("Database Error:", databaseError);
        status.textContent = "File uploaded but database save failed.";

        alert("Database Error: " + databaseError.message);
        return;
    }

    status.textContent = "Upload successful!";
    status.style.color = "";
    alert("Study material uploaded successfully!");
    setTimeout(() => {
    status.textContent = "";
    }, 3000);

    document.getElementById("materialTitle").value = "";
    document.getElementById("materialFile").value = "";

    await loadDocumentCount();
    await loadStudyMaterials();
    await loadSummaryMaterials();
}


// Upload button event
const uploadMaterialButton =
    document.getElementById("uploadMaterialButton");

uploadMaterialButton.addEventListener("click", function () {
    uploadStudyMaterial();
});


// ==========================================
// LOAD DOCUMENT COUNT
// ==========================================

async function loadDocumentCount() {
    const {
        data: { user }
    } = await supabaseClient.auth.getUser();

    if (!user) return;

    const { count, error } = await supabaseClient
        .from("study_materials")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id);

    if (error) {
        console.error("Error counting documents:", error);
        return;
    }

    document.getElementById("documentCount").textContent = count ?? 0;
}

loadDocumentCount();


// ==========================================
// LOAD STUDY MATERIALS
// WITH VIEW, DOWNLOAD AND DELETE BUTTONS
// ==========================================

async function loadStudyMaterials() {
    const {
        data: { user }
    } = await supabaseClient.auth.getUser();

    if (!user) return;

    const { data, error } = await supabaseClient
        .from("study_materials")
        .select(`
            id,
            title,
            file_name,
            file_url,
            created_at,
            subjects (
                subject_name
            )
        `)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Error loading study materials:", error);
        return;
    }

    const materialsList = document.getElementById("materialsList");
    materialsList.innerHTML = "";

    if (!data || data.length === 0) {
        materialsList.innerHTML = `
            <p class="text-muted">
                No study materials uploaded yet.
            </p>
        `;
        return;
    }

    data.forEach(function (material) {
        const div = document.createElement("div");
        div.className = "border rounded p-3 mb-3";

        // Material title
        const title = document.createElement("h5");
        title.textContent = "📄 " + material.title;

        // Subject name
        const subject = document.createElement("p");
        subject.className = "mb-1";

        const subjectName =
            material.subjects?.subject_name || "Unknown subject";

        subject.textContent = "Subject: " + subjectName;

        // File name
        const fileName = document.createElement("p");
        fileName.className = "text-muted mb-3";
        fileName.textContent = "File: " + material.file_name;

        // Buttons container
        const buttonContainer = document.createElement("div");
        buttonContainer.className = "d-flex gap-2 flex-wrap";

        // View / Download button
        const viewButton = document.createElement("button");
        viewButton.className = "btn btn-primary btn-sm";
        viewButton.textContent = "👁️ View / Download";

        viewButton.addEventListener("click", async function () {
            const { data: signedData, error: urlError } =
                await supabaseClient
                    .storage
                    .from("study_materials")
                    .createSignedUrl(material.file_url, 60);

            if (urlError) {
                console.error("File URL Error:", urlError);
                alert("Unable to open file: " + urlError.message);
                return;
            }

            window.open(signedData.signedUrl, "_blank");
        });

        // Delete button
        const deleteButton = document.createElement("button");
        deleteButton.className = "btn btn-danger btn-sm";
        deleteButton.textContent = "🗑️ Delete";

        deleteButton.addEventListener("click", function () {
            deleteStudyMaterial(material);
        });

        buttonContainer.appendChild(viewButton);
        buttonContainer.appendChild(deleteButton);

        div.appendChild(title);
        div.appendChild(subject);
        div.appendChild(fileName);
        div.appendChild(buttonContainer);

        materialsList.appendChild(div);
    });
}

loadStudyMaterials();


// ==========================================
// DELETE STUDY MATERIAL
// ==========================================

async function deleteStudyMaterial(material) {
    const confirmed = confirm(
        'Are you sure you want to delete "' +
        material.title +
        '"?\n\nThis will permanently delete the uploaded file.'
    );

    if (!confirmed) return;

    const {
        data: { user }
    } = await supabaseClient.auth.getUser();

    if (!user) {
        alert("Please login first.");
        return;
    }

    // Delete the file from Supabase Storage
    const { error: storageError } = await supabaseClient
        .storage
        .from("study_materials")
        .remove([material.file_url]);

    if (storageError) {
        console.error("Storage Delete Error:", storageError);
        alert("Could not delete the file: " + storageError.message);
        return;
    }

    // Delete the database record
    const { error: databaseError } = await supabaseClient
        .from("study_materials")
        .delete()
        .eq("id", material.id)
        .eq("user_id", user.id);

    if (databaseError) {
        console.error("Database Delete Error:", databaseError);

        alert(
            "The file was deleted, but its database record could not be deleted. " +
            databaseError.message
        );

        return;
    }

    alert("Study material deleted successfully!");

    // Refresh all related sections
    await loadStudyMaterials();
    await loadDocumentCount();
    await loadSummaryMaterials();
}

// ==========================================
// LOAD MATERIALS FOR AI SUMMARY
// ==========================================

async function loadSummaryMaterials() {
    const {
        data: { user }
    } = await supabaseClient.auth.getUser();

    if (!user) return;

    const { data, error } = await supabaseClient
        .from("study_materials")
        .select(`
            id,
            title,
            subjects (
                subject_name
            )
        `)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Error loading summary materials:", error);
        return;
    }

    const summaryMaterial =
        document.getElementById("summaryMaterial");

    // Reset dropdown before loading materials
    summaryMaterial.innerHTML =
        '<option value="">Select a study material</option>';

    data.forEach(function (material) {
        const option = document.createElement("option");

        option.value = material.id;

        option.textContent =
            (material.subjects?.subject_name || "Subject") +
            " - " +
            material.title;

        summaryMaterial.appendChild(option);
    });
}

loadSummaryMaterials();


// ==========================================
// GENERATE AI SUMMARY
// ==========================================

const generateSummaryButton =
    document.getElementById("generateSummaryButton");

generateSummaryButton.addEventListener("click", async function () {
    const selectedMaterial =
        document.getElementById("summaryMaterial").value;

    const summaryStatus =
        document.getElementById("summaryStatus");

    const summaryResult =
        document.getElementById("summaryResult");

    if (!selectedMaterial) {
        alert("Please select a study material.");
        return;
    }

    summaryStatus.textContent = "Preparing your material...";
    summaryResult.innerHTML = "";

    // Prevent multiple clicks while processing
    generateSummaryButton.disabled = true;

    try {
        // Get selected material details
        const { data: material, error } = await supabaseClient
            .from("study_materials")
            .select("title, file_name, file_url")
            .eq("id", selectedMaterial)
            .single();

        if (error || !material) {
            throw new Error("Could not load the selected material.");
        }

        summaryStatus.textContent = "Downloading your material...";

        // Download PDF from Supabase Storage
        const { data: fileData, error: fileError } =
            await supabaseClient
                .storage
                .from("study_materials")
                .download(material.file_url);

        if (fileError || !fileData) {
            throw new Error(
                "Could not download the material: " +
                (fileError?.message || "File not found.")
            );
        }

        summaryStatus.textContent = "Reading your PDF...";

        // Extract text from PDF
        const pdfText = await extractPDFText(fileData);

        if (!pdfText.trim()) {
            throw new Error(
                "No readable text found in this PDF."
            );
        }

        summaryStatus.textContent = "Sending material to AI...";

        // Send extracted text to backend
        const response = await fetch(
            "https://studymate-ai-backend-33i9.onrender.com/api/summarize",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    text: pdfText
                })
            }
        );

        const responseText = await response.text();

        let result;

        try {
            result = JSON.parse(responseText);
        } catch (parseError) {
            throw new Error(
                "HTTP " + response.status +
                " response: " +
                responseText.slice(0, 300)
            );
        }

        if (!response.ok) {
    console.error("Backend error response:", result);

    throw new Error(
        result.error ||
        result.message ||
        "HTTP " + response.status + ": " + responseText
    );
}

        if (!result.summary) {
            throw new Error("The AI returned an empty summary.");
        }

        summaryStatus.textContent =
            "AI summary generated successfully!";

        // Display formatted summary
        summaryResult.innerHTML = `
            <div class="card shadow-sm p-4">
                <h4>🤖 AI Summary</h4>
                <div class="mt-3">
                    ${formatAISummary(result.summary)}
                </div>
            </div>
        `;

    } catch (error) {
        console.error("AI Summary Error:", error);

        summaryStatus.textContent =
            "Could not generate the AI summary.";

        alert("AI Summary Error: " + error.message);

    } finally {
        generateSummaryButton.disabled = false;
    }
});


// ==========================================
// GENERATE AI QUESTIONS
// ==========================================

const generateQuestionsButton =
    document.getElementById("generateQuestionsButton");

generateQuestionsButton.addEventListener("click", async function () {

    const selectedMaterial =
        document.getElementById("summaryMaterial").value;

    const questionsStatus =
        document.getElementById("questionsStatus");

    const questionsResult =
        document.getElementById("questionsResult");

    if (!selectedMaterial) {
        alert("Please select a study material first.");
        return;
    }

    generateQuestionsButton.disabled = true;
    questionsStatus.textContent = "Preparing your study material...";
    questionsResult.innerHTML = "";

    try {

        // Get selected material details
        const { data: material, error } = await supabaseClient
            .from("study_materials")
            .select("title, file_name, file_url")
            .eq("id", selectedMaterial)
            .single();

        if (error || !material) {
            throw new Error("Could not load the selected material.");
        }

        // Download PDF
        questionsStatus.textContent = "Downloading your PDF...";

        const { data: fileData, error: fileError } =
            await supabaseClient
                .storage
                .from("study_materials")
                .download(material.file_url);

        if (fileError || !fileData) {
            throw new Error("Could not download your study material.");
        }

        // Extract PDF text
        questionsStatus.textContent = "Reading your PDF...";

        const pdfText = await extractPDFText(fileData);

        if (!pdfText.trim()) {
            throw new Error("No readable text found in this PDF.");
        }

        // Send extracted text to backend
        questionsStatus.textContent = "Generating exam questions using AI...";

        const response = await fetch(
            "https://studymate-ai-backend-33i9.onrender.com/api/generate-questions",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    text: pdfText
                })
            }
        );

        const responseText = await response.text();

        let result;

        try {
            result = JSON.parse(responseText);
        } catch (error) {
            throw new Error("Invalid response received from the backend.");
        }

        if (!response.ok) {
            throw new Error(
                result.error || "Could not generate questions."
            );
        }

        if (!result.questions) {
            throw new Error("No questions were returned by the AI.");
        }

        // Display generated questions
        const questionSections = [
            {
                title: "2-Mark Questions",
                questions: result.questions.twoMark
            },
            {
                title: "5-Mark Questions",
                questions: result.questions.fiveMark
            },
            {
                title: "10-Mark Questions",
                questions: result.questions.tenMark
            }
        ];

        questionSections.forEach(function (section) {

            const sectionDiv = document.createElement("div");
            sectionDiv.className = "question-section";

            const heading = document.createElement("h5");
            heading.textContent = section.title;

            sectionDiv.appendChild(heading);

            const list = document.createElement("ol");

            (section.questions || []).forEach(function (question) {

                const item = document.createElement("li");
                item.textContent = question;

                list.appendChild(item);
            });

            sectionDiv.appendChild(list);
            questionsResult.appendChild(sectionDiv);
        });

        questionsStatus.textContent =
            "Exam questions generated successfully! 🎉";

    } catch (error) {

        console.error("Question Generator Error:", error);

        questionsStatus.textContent =
            "Could not generate questions.";

        alert("Question Generator Error: " + error.message);

    } finally {

        generateQuestionsButton.disabled = false;

    }

});



// ==========================================
// EXTRACT TEXT FROM PDF
// ==========================================

async function extractPDFText(pdfBlob) {
    const arrayBuffer = await pdfBlob.arrayBuffer();

    const pdf = await pdfjsLib.getDocument({
        data: arrayBuffer
    }).promise;

    let fullText = "";

    for (
        let pageNumber = 1;
        pageNumber <= pdf.numPages;
        pageNumber++
    ) {
        const page = await pdf.getPage(pageNumber);

        const textContent = await page.getTextContent();

        const pageText = textContent.items
            .map(function (item) {
                return item.str || "";
            })
            .join(" ");

        fullText += pageText + "\n\n";
    }

    return fullText;
}

// ==========================================
// STUDY GOALS FEATURE
// ==========================================

(async function initializeStudyGoals() {
    const goalForm = document.getElementById("studyGoalForm");
    const goalTitleInput = document.getElementById("goalTitle");
    const goalSubjectSelect = document.getElementById("goalSubject");
    const goalDueDateInput = document.getElementById("goalDueDate");
    const goalStatus = document.getElementById("goalStatus");
    const goalsList = document.getElementById("studyGoalsList");
    const totalGoalsCount = document.getElementById("totalGoalsCount");
    const completedGoalsCount = document.getElementById("completedGoalsCount");
    const goalProgressBar = document.getElementById("goalProgressBar");
    const addGoalButton = document.getElementById("addGoalButton");

    // Check required HTML elements
    if (
        !goalForm ||
        !goalTitleInput ||
        !goalSubjectSelect ||
        !goalDueDateInput ||
        !goalStatus ||
        !goalsList ||
        !totalGoalsCount ||
        !completedGoalsCount ||
        !goalProgressBar ||
        !addGoalButton
    ) {
        console.error("Study Goals HTML elements are missing.");
        return;
    }

    let currentUser = null;

    // Get logged-in user
    async function getCurrentUser() {
        const { data, error } = await supabaseClient.auth.getUser();

        if (error || !data.user) {
            throw new Error("Please log in to manage your study goals.");
        }

        currentUser = data.user;
        return currentUser;
    }

    // Display status message
    function showGoalStatus(message, isError = false) {
        goalStatus.textContent = message;
        goalStatus.className = isError
            ? "mt-3 mb-0 text-danger"
            : "mt-3 mb-0 text-success";
    }

    // Escape text before displaying it as HTML
    function escapeGoalHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, function (char) {
            return {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            }[char];
        });
    }

    // Load subjects into the Study Goals dropdown
    async function loadGoalSubjects() {
        const { data, error } = await supabaseClient
            .from("subjects")
            .select("id, subject_name")
            .eq("user_id", currentUser.id)
            .order("subject_name");

        if (error) {
            console.error("Could not load subjects:", error);
            showGoalStatus("Could not load subjects.", true);
            return;
        }

        goalSubjectSelect.replaceChildren();

        const defaultOption = document.createElement("option");
        defaultOption.value = "";
        defaultOption.textContent = "Select a subject";
        goalSubjectSelect.appendChild(defaultOption);

        (data || []).forEach(function (subject) {
            const option = document.createElement("option");
            option.value = subject.id;
            option.textContent = subject.subject_name;
            goalSubjectSelect.appendChild(option);
        });
    }

    // Load Study Goals from Supabase
    async function loadStudyGoals() {
        goalsList.innerHTML =
            '<p class="text-muted">Loading study goals...</p>';

        const { data, error } = await supabaseClient
            .from("study_goals")
            .select("id, title, subject_id, due_date, is_completed")
            .eq("user_id", currentUser.id)
            .order("created_at", { ascending: false });

        if (error) {
            console.error("Could not load study goals:", error);

            goalsList.innerHTML =
                '<p class="text-danger">Could not load study goals.</p>';

            return;
        }

        const goals = data || [];
        const completed = goals.filter(function (goal) {
            return goal.is_completed;
        }).length;

        const total = goals.length;
        const percentage = total === 0
            ? 0
            : Math.round((completed / total) * 100);

        totalGoalsCount.textContent = total;
        completedGoalsCount.textContent = completed;

        goalProgressBar.style.width = percentage + "%";
        goalProgressBar.textContent = percentage + "%";
        goalProgressBar.setAttribute("aria-valuenow", percentage);

        if (total === 0) {
            goalsList.innerHTML =
                '<p class="text-muted">No study goals yet. Add your first goal above!</p>';
            return;
        }

        // Get subject names for the goals
        const { data: subjects, error: subjectError } =
            await supabaseClient
                .from("subjects")
                .select("id, subject_name")
                .eq("user_id", currentUser.id);

        if (subjectError) {
            console.error("Could not load subject names:", subjectError);
        }

        const subjectMap = new Map(
            (subjects || []).map(function (subject) {
                return [String(subject.id), subject.subject_name];
            })
        );

        goalsList.innerHTML = goals.map(function (goal) {
            const title = escapeGoalHTML(goal.title);
            const subjectName = escapeGoalHTML(
                subjectMap.get(String(goal.subject_id)) || "No subject"
            );

            const dueDate = escapeGoalHTML(goal.due_date);
            const isCompleted = goal.is_completed;

            return `
                <div class="card mb-3 p-3">
                    <div class="d-flex justify-content-between
                                align-items-start flex-wrap gap-3">

                        <div>
                            <h6 class="${isCompleted
                                ? "text-decoration-line-through text-muted"
                                : ""}">
                                ${title}
                            </h6>

                            <p class="mb-1 text-muted">
                                📚 ${subjectName}
                            </p>

                            <p class="mb-2 text-muted">
                                📅 Due: ${dueDate}
                            </p>

                            <span class="badge ${
                                isCompleted
                                    ? "bg-success"
                                    : "bg-warning text-dark"
                            }">
                                ${isCompleted ? "Completed" : "Pending"}
                            </span>
                        </div>

                        <div class="d-flex gap-2 flex-wrap">
                            ${
                                isCompleted
                                    ? ""
                                    : `<button
                                        type="button"
                                        class="btn btn-sm btn-success"
                                        data-goal-action="complete"
                                        data-goal-id="${goal.id}">
                                        Mark Complete
                                    </button>`
                            }

                            <button
                                type="button"
                                class="btn btn-sm btn-outline-danger"
                                data-goal-action="delete"
                                data-goal-id="${goal.id}">
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }).join("");
    }

    // Add a new Study Goal
    goalForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const title = goalTitleInput.value.trim();
        const subjectId = goalSubjectSelect.value;
        const dueDate = goalDueDateInput.value;

        if (!title || !subjectId || !dueDate) {
            showGoalStatus("Please fill in all fields.", true);
            return;
        }

        if (dueDate < new Date().toLocaleDateString("en-CA")) {
            showGoalStatus("Please choose today or a future date.", true);
            return;
        }

        addGoalButton.disabled = true;
        showGoalStatus("Adding your study goal...");

        try {
            await getCurrentUser();

            const { error } = await supabaseClient
                .from("study_goals")
                .insert({
                    user_id: currentUser.id,
                    title: title,
                    subject_id: Number(subjectId),
                    due_date: dueDate
                });

            if (error) {
                throw error;
            }

            goalForm.reset();

            showGoalStatus("Study goal added successfully! 🎉");

            await loadStudyGoals();
        } catch (error) {
            console.error("Error adding study goal:", error);
            showGoalStatus(
                error.message || "Could not add study goal.",
                true
            );
        } finally {
            addGoalButton.disabled = false;
        }
    });

    // Complete or delete a Study Goal
    goalsList.addEventListener("click", async function (event) {
        const button = event.target.closest("[data-goal-action]");

        if (!button) {
            return;
        }

        const action = button.dataset.goalAction;
        const goalId = button.dataset.goalId;

        if (!goalId) {
            return;
        }

        if (
            action === "delete" &&
            !confirm("Are you sure you want to delete this study goal?")
        ) {
            return;
        }

        button.disabled = true;

        try {
            await getCurrentUser();

            let result;

            if (action === "complete") {
                result = await supabaseClient
                    .from("study_goals")
                    .update({ is_completed: true })
                    .eq("id", goalId)
                    .eq("user_id", currentUser.id);
            } else if (action === "delete") {
                result = await supabaseClient
                    .from("study_goals")
                    .delete()
                    .eq("id", goalId)
                    .eq("user_id", currentUser.id);
            } else {
                return;
            }

            if (result.error) {
                throw result.error;
            }

            showGoalStatus(
                action === "complete"
                    ? "Goal marked as completed! 🎉"
                    : "Study goal deleted."
            );

            await loadStudyGoals();
        } catch (error) {
            console.error("Study Goal action failed:", error);

            showGoalStatus(
                error.message || "Could not update the study goal.",
                true
            );

            button.disabled = false;
        }
    });

    // Initialize Study Goals
    try {
        await getCurrentUser();
        await loadGoalSubjects();
        await loadStudyGoals();
    } catch (error) {
        console.error("Study Goals initialization failed:", error);

        showGoalStatus(
            error.message || "Could not initialize Study Goals.",
            true
        );
    }
})();


// ==========================================
// SIDEBAR NAVIGATION
// ==========================================

const sidebarLinks = document.querySelectorAll(".sidebar-link");

sidebarLinks.forEach(function (link) {

    link.addEventListener("click", function () {

        // Remove active state from all links
        sidebarLinks.forEach(function (item) {
            item.classList.remove("active");
        });

        // Highlight the selected link
        this.classList.add("active");

    });

});


// ==========================================
// MOBILE PROFILE DROPDOWN
// ==========================================

const profileDropdownButton = document.getElementById("profileDropdownButton");
const mobileProfileDropdown = document.getElementById("mobileProfileDropdown");

if (profileDropdownButton && mobileProfileDropdown) {

    profileDropdownButton.addEventListener("click", function () {

        // Only work on mobile screens
        if (window.innerWidth <= 767) {

            mobileProfileDropdown.classList.toggle("show");

            const isExpanded = mobileProfileDropdown.classList.contains("show");

            profileDropdownButton.setAttribute("aria-expanded", isExpanded);

        }

    });

    // Close dropdown when a navigation link is clicked
    const mobileDropdownLinks = document.querySelectorAll(".mobile-dropdown-link");

    mobileDropdownLinks.forEach(function (link) {

        link.addEventListener("click", function () {

            mobileProfileDropdown.classList.remove("show");
            profileDropdownButton.setAttribute("aria-expanded", "false");

        });

    });

    // Close dropdown when clicking outside
    document.addEventListener("click", function (event) {

        if (
            window.innerWidth <= 767 &&
            !profileDropdownButton.contains(event.target) &&
            !mobileProfileDropdown.contains(event.target)
        ) {

            mobileProfileDropdown.classList.remove("show");
            profileDropdownButton.setAttribute("aria-expanded", "false");

        }

    });

    // Mobile logout uses the existing logout button
    const mobileLogoutButton = document.getElementById("mobileLogoutButton");

    if (mobileLogoutButton) {

        mobileLogoutButton.addEventListener("click", function () {

            document.getElementById("logoutButton").click();

        });

    }

}
