// Toggle Transcript Function
function toggleTranscript(button) {
  const container = button.closest('.transcript-accordion');
  container.classList.toggle('expanded');
  button.textContent = container.classList.contains('expanded') ? 'Read Less' : 'Read More';
}

// Toggle Parent Class Function
function toggleParentClass(event) {
  const target = event.target;
  const parent = target.parentElement;
  parent.classList.toggle('active');
}

// Comment Form Validation
document.addEventListener('DOMContentLoaded', function () {
  const authorField = document.getElementById('CommentForm-author');
  const emailField = document.getElementById('CommentForm-email');
  const bodyField = document.getElementById('CommentForm-body');
  const submitButton = document.querySelector('.comment-submit');

  if (authorField && emailField && bodyField && submitButton) {
    // Ensure button is disabled initially
    submitButton.style.opacity = '0.5';
    submitButton.style.pointerEvents = 'none';

    // Function to check if all fields are filled
    function checkFields() {
      if (authorField.value.trim() !== '' && emailField.value.trim() !== '' && bodyField.value.trim() !== '') {
        submitButton.style.opacity = '1';
        submitButton.style.pointerEvents = 'auto';
      } else {
        submitButton.style.opacity = '0.5';
        submitButton.style.pointerEvents = 'none';
      }
    }

    // Add event listeners to input fields
    authorField.addEventListener('input', checkFields);
    emailField.addEventListener('input', checkFields);
    bodyField.addEventListener('input', checkFields);
  }
});

// Hide Empty Elements (runs immediately)
document.querySelectorAll('p').forEach((p) => {
  const span = p.querySelector('span');
  if (span && span.innerHTML.trim() === '') {
    p.style.display = 'none';
  }
});

document.querySelectorAll('.article-template span').forEach((span) => {
  if (!span.textContent.trim() || span.innerHTML.replace(/&nbsp;/g, '').trim() === '') {
    span.style.display = 'none';
  }
});

// Make functions globally available
window.toggleTranscript = toggleTranscript;
window.toggleParentClass = toggleParentClass;