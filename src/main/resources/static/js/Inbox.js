document.addEventListener('DOMContentLoaded', function () {
    const taskContainers = document.querySelectorAll('.task-list-container');

    taskContainers.forEach(container => {
        new Sortable(container, {
            group: 'kanban',
            animation: 150,
            ghostClass: 'sortable-ghost',

            onEnd: function (evt) {
                // 1. Find the column where the task was dropped
                const newColumn = evt.to.closest('.column');
                const newSwimlaneName = newColumn.getAttribute('data-swimline');

                // 2. Get ALL tasks in this column in their exact current visual order
                const taskCards = newColumn.querySelectorAll('.task-card');
                const orderedTaskIds = Array.from(taskCards).map(card => card.getAttribute('data-id'));

                console.log(`Updating swimlane: ${newSwimlaneName} with new order:`, orderedTaskIds);

                const csrfToken = document.querySelector('meta[name="_csrf"]').getAttribute('content');
                const csrfHeader = document.querySelector('meta[name="_csrf_header"]').getAttribute('content');

                // 3. Send the entire ordered list to Spring Boot
                fetch('/api/tasks/reorder', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        [csrfHeader]: csrfToken
                    },
                    body: JSON.stringify({
                        swimlane: newSwimlaneName,
                        taskIds: orderedTaskIds
                    })
                })
                .then(response => {
                    if (!response.ok) {
                        console.error("Failed to update task order.");
                    } else {
                        console.log("Order saved successfully!");
                    }
                })
                .catch(error => {
                    console.error("Network error:", error);
                });
            }
        });
    });
});