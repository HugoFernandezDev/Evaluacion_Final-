package pe.edu.vallegrande.agropacayales.model;

import java.time.LocalDateTime;

public interface LogicalDeletable {

    void setStatus(Boolean status);

    void setDeletedAt(LocalDateTime deletedAt);

    void setRestoredAt(LocalDateTime restoredAt);

    default void markDeleted(LocalDateTime deletionTime) {
        setStatus(false);
        setDeletedAt(deletionTime);
    }

    default void markRestored(LocalDateTime restorationTime) {
        setStatus(true);
        setRestoredAt(restorationTime);
    }
}
